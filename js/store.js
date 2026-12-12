// Data store + sync with OneDrive (Microsoft Graph) or local browser storage.
import { CONFIG } from '../config.js';

const GRAPH = 'https://graph.microsoft.com/v1.0';
const DATA_FILE = 'mieszkania-data.json';
const LS_CACHE = 'mieszkania.cache.v1';
const LS_LOC = 'mieszkania.location.v1';
const SCOPES = ['Files.ReadWrite.All', 'User.Read'];
export const DATA_FILE_NAME = DATA_FILE;
export const COLLECTIONS = ['apartments', 'categories', 'transactions', 'leases', 'meters', 'readings', 'tariffs', 'invoices', 'settlements', 'providers', 'users'];

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
export const nowIso = () => new Date().toISOString();

export function emptyData() {
  const t = nowIso();
  const cats = [
    ['Przychód', 'Czynsz najmu'], ['Przychód', 'Kaucja'], ['Przychód', 'Opłaty od najemcy'], ['Przychód', 'Inne przychody'],
    ['Media', 'Czynsz administracyjny'], ['Media', 'Prąd'], ['Media', 'Gaz'], ['Media', 'Woda'], ['Media', 'Internet / TV'],
    ['Koszt', 'Ubezpieczenie'], ['Koszt', 'Wyposażenie i remont'], ['Koszt', 'Środki czystości'], ['Koszt', 'Ogłoszenia'], ['Koszt', 'Inne koszty'],
    ['Koszt', 'Urząd skarbowy'], ['Koszt', 'Opłaty bankowe'], ['Koszt', 'Podatek od nieruchomości'],
    ['Wspólnik', 'Wpłata wspólnika'], ['Wspólnik', 'Wypłata wspólnika'],
  ].map(([type, name]) => ({ id: uid(), type, name, updatedAt: t }));
  const d = { schema: 1, settings: { id: 'settings', partners: [], updatedAt: t }, categories: cats };
  for (const c of COLLECTIONS) if (!d[c]) d[c] = [];
  return d;
}
export function normalize(d) {
  d = d || emptyData();
  d.settings = d.settings || { id: 'settings', partners: [], updatedAt: '' };
  for (const c of COLLECTIONS) d[c] = d[c] || [];
  return d;
}

// ---------- merge (record level, newest updatedAt wins; deletions are tombstones) ----------
export function merge(a, b) {
  a = normalize(a); b = normalize(b);
  const out = { schema: Math.max(a.schema || 1, b.schema || 1) };
  out.settings = (b.settings.updatedAt || '') > (a.settings.updatedAt || '') ? b.settings : a.settings;
  for (const c of COLLECTIONS) {
    const m = new Map();
    for (const r of a[c]) m.set(r.id, r);
    for (const r of b[c]) { const x = m.get(r.id); if (!x || (r.updatedAt || '') > (x.updatedAt || '')) m.set(r.id, r); }
    out[c] = [...m.values()];
  }
  return out;
}

// ---------- auth ----------
let msalApp = null, account = null;
export function authAvailable() { return !!(CONFIG.clientId && window.msal) || !!window.__mieszkaniaAuthOverride; }
export async function initAuth() {
  if (window.__mieszkaniaAuthOverride) { account = window.__mieszkaniaAuthOverride.account; return account; }
  if (!CONFIG.clientId || !window.msal) return null;
  const base = new URL('.', location.href).href;
  msalApp = new window.msal.PublicClientApplication({
    auth: { clientId: CONFIG.clientId, authority: CONFIG.authority || 'https://login.microsoftonline.com/consumers', redirectUri: base + 'redirect.html', postLogoutRedirectUri: base + 'redirect.html' },
    cache: { cacheLocation: 'localStorage' },
  });
  await msalApp.initialize();
  const res = await msalApp.handleRedirectPromise();
  if (res && res.account) account = res.account;
  if (!account) account = msalApp.getAllAccounts()[0] || null;
  if (account) msalApp.setActiveAccount(account);
  return account;
}
export function currentUser() { return account; }
export async function login() { await msalApp.loginRedirect({ scopes: SCOPES, redirectStartPage: location.href }); }
export async function logout() { if (msalApp) await msalApp.logoutRedirect({ account }); }
async function token() {
  if (window.__mieszkaniaAuthOverride) return window.__mieszkaniaAuthOverride.getToken();
  try {
    return (await msalApp.acquireTokenSilent({ scopes: SCOPES, account })).accessToken;
  } catch (e) {
    await msalApp.acquireTokenRedirect({ scopes: SCOPES, account, redirectStartPage: location.href });
    throw e;
  }
}
export async function g(path, opts = {}) {
  const url = path.startsWith('http') ? path : GRAPH + path;
  const headers = { Authorization: 'Bearer ' + await token(), ...(opts.headers || {}) };
  const res = await fetch(url, { ...opts, headers });
  return res;
}
export async function gj(path, opts) {
  const res = await g(path, opts);
  if (!res.ok) { const e = new Error(`Graph ${res.status}: ${await res.text()}`); e.status = res.status; throw e; }
  return res.status === 204 ? null : res.json();
}
export const enc = (p) => p.split('/').map(encodeURIComponent).join('/');
export function shareId(url) {
  const b64 = btoa(unescape(encodeURIComponent(url.trim())));
  return 'u!' + b64.replace(/=+$/, '').replace(/\//g, '_').replace(/\+/g, '-');
}

// ---------- location ----------
export function getLocation() { try { return JSON.parse(localStorage.getItem(LS_LOC)) || null; } catch { return null; } }
export function setLocation(loc) { if (loc) localStorage.setItem(LS_LOC, JSON.stringify(loc)); else localStorage.removeItem(LS_LOC); }

// resolve {driveId, folderId, webUrl} for the data folder
export async function resolveFolder(loc) {
  if (loc.mode === 'shared') {
    const it = await gj(`/shares/${shareId(loc.shareUrl)}/driveItem`, { headers: { Prefer: 'redeemSharingLink' } });
    if (!it.folder) throw new Error('Link nie prowadzi do folderu. Udostępnij folder (nie pojedynczy plik).');
    return { driveId: it.parentReference.driveId, folderId: it.id, webUrl: it.webUrl, name: it.name };
  }
  if (loc.mode === 'item') return folderById(loc.driveId, loc.folderId);
  const name = loc.folder || CONFIG.ownerFolder || 'Mieszkania';
  let res = await g(`/me/drive/root:/${enc(name)}`);
  if (res.status === 404) {
    await gj('/me/drive/root/children', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name, folder: {}, '@microsoft.graph.conflictBehavior': 'fail' }) });
    res = await g(`/me/drive/root:/${enc(name)}`);
  }
  if (!res.ok) throw new Error('Nie mogę otworzyć folderu ' + name + ': ' + res.status);
  const it = await res.json();
  return { driveId: it.parentReference.driveId, folderId: it.id, webUrl: it.webUrl, name: it.name };
}

export async function folderById(driveId, folderId) {
  const it = await gj(`/drives/${driveId}/items/${folderId}?$select=id,name,webUrl,folder,parentReference`);
  return { driveId: it.parentReference?.driveId || driveId, folderId: it.id, webUrl: it.webUrl, name: it.name };
}
let _myDrive = null;
export async function myDriveId() {
  if (_myDrive) return _myDrive;
  try { _myDrive = (await gj('/me/drive?$select=id')).id; } catch { _myDrive = ''; }
  return _myDrive;
}
export async function hasDataFile(f) {
  const res = await g(`/drives/${f.driveId}/items/${f.folderId}:/${DATA_FILE}?$select=id`);
  return res.ok;
}
export async function childFolders(f) {
  const out = []; let url = `/drives/${f.driveId}/items/${f.folderId}/children?$select=id,name,webUrl,folder,parentReference&$top=200`;
  while (url) { const r = await gj(url); for (const it of r.value || []) if (it.folder) out.push({ driveId: it.parentReference?.driveId || f.driveId, folderId: it.id, webUrl: it.webUrl, name: it.name }); url = r['@odata.nextLink'] || null; }
  return out;
}
export async function createFolder(parent, name) {
  const it = await gj(`/drives/${parent.driveId}/items/${parent.folderId}/children`, { method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, folder: {}, '@microsoft.graph.conflictBehavior': 'rename' }) });
  return { driveId: it.parentReference?.driveId || parent.driveId, folderId: it.id, webUrl: it.webUrl, name: it.name };
}
export async function writeDataFile(f, data) {
  return gj(`/drives/${f.driveId}/items/${f.folderId}:/${DATA_FILE}:/content`, { method: 'PUT', headers: { 'Content-Type': 'application/json', 'If-None-Match': '*' }, body: JSON.stringify(data) });
}
export async function itemAt(f, relPath) {
  const res = await g(`/drives/${f.driveId}/items/${f.folderId}:/${enc(relPath)}?$select=id,name`);
  return res.ok ? res.json() : null;
}
export async function patchItem(driveId, itemId, body) {
  return gj(`/drives/${driveId}/items/${itemId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}
export async function folderPermissions(f) { const st = new Store(); st.mode = 'onedrive'; st.folder = f; return st.listPermissions(); }

// ---------- Store ----------
export class Store {
  constructor() {
    this.data = null; this.etag = null; this.mode = null; this.folder = null;
    this.dirty = false; this.status = 'idle'; this.lastSync = null; this.error = null;
    this.listeners = new Set(); this._timer = null; this._saving = null;
  }
  on(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
  emit(kind) { for (const f of this.listeners) f(kind); }
  setStatus(s, err) { this.status = s; this.error = err || null; this.emit('status'); }

  cacheKey() { return LS_CACHE + '.' + this.mode + (this.mode === 'onedrive' && this.folder ? '.' + this.folder.folderId : ''); }
  loadCache() {
    try { const c = JSON.parse(localStorage.getItem(this.cacheKey())); if (c) { this.data = normalize(c.data); this.etag = c.etag; this.dirty = !!c.dirty; return true; } } catch { }
    return false;
  }
  saveCache() { try { localStorage.setItem(this.cacheKey(), JSON.stringify({ data: this.data, etag: this.etag, dirty: this.dirty, mode: this.mode })); } catch (e) { console.warn('cache', e); } }

  async openLocal() {
    this.mode = 'local';
    if (!this.loadCache()) this.data = emptyData();
    this.dirty = false; this.setStatus('local'); this.emit('data');
  }
  async openOneDrive(loc) { return this.openFolder(await resolveFolder(loc)); }
  async openFolder(folder) {
    this.mode = 'onedrive';
    this.folder = folder;
    this.loadCache();
    this.setStatus('syncing');
    const remote = await this.fetchRemote();
    if (!remote) { this.data = this.data && this.dirty ? this.data : null; this.etag = null; this.setStatus('nofile'); this.emit('data'); return 'nofile'; }
    this.data = this.dirty && this.data ? merge(remote.data, this.data) : remote.data;
    this.etag = remote.etag;
    if (this.dirty) await this.push(); else { this.saveCache(); this.lastSync = new Date(); this.setStatus('synced'); }
    this.emit('data');
    this.startPolling();
    return 'ok';
  }
  async fetchRemote() {
    const f = this.folder;
    const res = await g(`/drives/${f.driveId}/items/${f.folderId}:/${DATA_FILE}`);
    if (res.status === 404) return null;
    if (!res.ok) throw new Error('Odczyt danych: ' + res.status);
    const meta = await res.json();
    const url = meta['@microsoft.graph.downloadUrl'];
    const body = await (url ? fetch(url) : g(`/drives/${f.driveId}/items/${meta.id}/content`));
    return { data: normalize(await body.json()), etag: meta.eTag };
  }
  async createRemote(data) {
    this.data = normalize(data); this.etag = null; this.dirty = true;
    await this.push(true); this.emit('data'); this.startPolling();
  }
  // apply a change; fn receives data and returns nothing
  change(fn) {
    fn(this.data);
    this.dirty = true; this.saveCache(); this.emit('data');
    if (this.mode === 'onedrive') { clearTimeout(this._timer); this._timer = setTimeout(() => this.push(), 700); this.setStatus('pending'); }
    else { this.dirty = false; this.saveCache(); }
  }
  async push(first = false) {
    if (this.mode !== 'onedrive') return;
    if (this.readOnly) return; // view-only users never write to OneDrive
    if (this._saving) { await this._saving; if (!this.dirty) return; }
    this._saving = (async () => {
      const f = this.folder;
      for (let attempt = 0; attempt < 4; attempt++) {
        try {
          this.setStatus('syncing');
          const headers = { 'Content-Type': 'application/json' };
          if (this.etag) headers['If-Match'] = this.etag; else if (first) headers['If-None-Match'] = '*';
          const res = await g(`/drives/${f.driveId}/items/${f.folderId}:/${DATA_FILE}:/content`, { method: 'PUT', headers, body: JSON.stringify(this.data) });
          if (res.status === 412 || res.status === 409) { // someone else saved in the meantime – merge and retry
            const remote = await this.fetchRemote();
            if (remote) { this.data = merge(remote.data, this.data); this.etag = remote.etag; this.emit('data'); }
            continue;
          }
          if (!res.ok) throw new Error('Zapis: ' + res.status + ' ' + await res.text());
          const it = await res.json();
          this.etag = it.eTag; this.dirty = false; this.lastSync = new Date();
          this.saveCache(); this.setStatus('synced');
          this.dailyBackup().catch((e) => console.warn('backup', e));
          return;
        } catch (e) {
          console.error(e); this.saveCache(); this.setStatus(navigator.onLine ? 'error' : 'offline', e.message); return;
        }
      }
      this.setStatus('error', 'Konflikt zapisu – spróbuj ponownie.');
    })();
    try { await this._saving; } finally { this._saving = null; }
  }
  async pull() {
    if (this.mode !== 'onedrive' || !this.folder || this._saving) return;
    try {
      const f = this.folder;
      const res = await g(`/drives/${f.driveId}/items/${f.folderId}:/${DATA_FILE}?$select=eTag`);
      if (!res.ok) return;
      const { eTag } = await res.json();
      if (eTag === this.etag) { if (this.dirty) this.push(); return; }
      const remote = await this.fetchRemote();
      this.data = this.dirty ? merge(remote.data, this.data) : remote.data;
      this.etag = remote.etag; this.saveCache(); this.lastSync = new Date(); this.emit('data');
      if (this.dirty) await this.push(); else this.setStatus('synced');
    } catch (e) { console.warn('pull', e); }
  }
  stopPolling() { clearInterval(this._poll); this._poll = null; }
  startPolling() {
    if (this._poll) return;
    this._poll = setInterval(() => this.pull(), 60000);
    window.addEventListener('focus', () => this.pull());
    window.addEventListener('online', () => this.pull());
  }
  async dailyBackup() {
    const day = new Date().toISOString().slice(0, 10);
    const key = 'mieszkania.backup.' + this.folder.folderId;
    if (localStorage.getItem(key) === day) return;
    const f = this.folder;
    await g(`/drives/${f.driveId}/items/${f.folderId}:/Kopie/mieszkania-data-${day}.json:/content`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(this.data) });
    localStorage.setItem(key, day);
  }
  // ---------- folder sharing (real OneDrive permissions) ----------
  // role: 'write' or 'read'. Sends Microsoft's invitation e-mail. Returns the created permission.
  async invite(email, role, message, send = true) {
    if (this.mode !== 'onedrive') throw new Error('Udostępnianie działa tylko z OneDrive.');
    const f = this.folder;
    const r = await gj(`/drives/${f.driveId}/items/${f.folderId}/invite`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ recipients: [{ email }], requireSignIn: true, sendInvitation: send, roles: [role], message: message || '' }),
    });
    return (r && r.value && r.value[0]) || null;
  }
  async listPermissions() {
    if (this.mode !== 'onedrive') return [];
    const f = this.folder;
    const r = await gj(`/drives/${f.driveId}/items/${f.folderId}/permissions`);
    return (r.value || []).map((p) => {
      const u = p.grantedTo?.user || p.grantedToV2?.user || (p.grantedToIdentities || p.grantedToIdentitiesV2 || [])[0]?.user || {};
      return { id: p.id, roles: p.roles || [], inherited: !!p.inheritedFrom, link: !!p.link, linkType: p.link?.type || '', linkScope: p.link?.scope || '',
        name: u.displayName || '', email: (u.email || p.invitation?.email || '').toLowerCase(), owner: (p.roles || []).includes('owner') };
    });
  }
  async removePermission(id) {
    const f = this.folder;
    const res = await g(`/drives/${f.driveId}/items/${f.folderId}/permissions/${encodeURIComponent(id)}`, { method: 'DELETE' });
    if (!res.ok && res.status !== 404) throw new Error('Usuwanie dostępu: ' + res.status + ' ' + await res.text());
  }
  async setPermissionRole(id, role) {
    const f = this.folder;
    return gj(`/drives/${f.driveId}/items/${f.folderId}/permissions/${encodeURIComponent(id)}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ roles: [role] }),
    });
  }

  // upload an attachment into the OneDrive folder; returns {name, webUrl, itemId}
  async upload(subPath, file, fileName) {
    if (this.mode !== 'onedrive') throw new Error('Załączniki działają tylko z OneDrive.');
    const f = this.folder;
    const safe = (fileName || file.name).replace(/[\\/:*?"<>|#%]/g, '_');
    const res = await g(`/drives/${f.driveId}/items/${f.folderId}:/${enc(subPath + '/' + safe)}:/content?@microsoft.graph.conflictBehavior=rename`, { method: 'PUT', headers: { 'Content-Type': file.type || 'application/octet-stream' }, body: file });
    if (!res.ok) throw new Error('Wysyłanie pliku: ' + res.status + ' ' + await res.text());
    const it = await res.json();
    return { name: it.name, webUrl: it.webUrl, itemId: it.id };
  }
  async openAttachment(att) {
    // webUrl opens in OneDrive viewer (requires being signed in to OneDrive in the browser)
    window.open(att.webUrl, '_blank', 'noopener');
  }
}

// shrink phone photos before upload
export async function shrinkImage(file, max = 1600) {
  if (!file.type.startsWith('image/')) return file;
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas'); c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((r) => c.toBlob(r, 'image/jpeg', 0.85));
    return new File([blob], file.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' });
  } catch { return file; }
}
