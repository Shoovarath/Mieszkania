import { LANG, setLang } from './i18n.js';
import { CONFIG } from '../config.js';
import * as C from './calc.js';
import { h, toast, pickFile } from './ui.js';
import { initAuth, authAvailable, login, logout, currentUser, getLocation, setLocation, emptyData, myDriveId } from './store.js';
import { addPlace } from './workspace.js';
import { store, ui, saveUi, apts, partners, setRender, upsert, users, me, myEmail, isAdmin, canEdit, canEditApt, rankIn, ROLES } from './ctx.js';
import { uid, nowIso } from './store.js';
import { viewUsers } from './users.js';
import { ic } from './icons.js';
import { startDecor } from './decor.js';
import { viewDashboard, viewTransactions, viewInvoices, viewMeters, viewLeases, viewPartners, viewSettings } from './views.js';
import { viewSettlements, viewSettlementEditor } from './settle.js';

const LS_MODE = 'mieszkania.mode.v1';
const app = document.getElementById('app');
const TABS = [
  ['pulpit', 'Pulpit', '', 'layout-dashboard'], ['transakcje', 'Transakcje', '', 'arrow-left-right'], ['faktury', 'Faktury', '', 'receipt-text'],
  ['liczniki', 'Liczniki', '', 'gauge'], ['rozliczenia', 'Rozliczenia', '', 'calculator'], ['umowy', 'Umowy', '', 'file-signature'],
  ['wspolnicy', 'Wspólnicy i lata', '', 'users-round'], ['ustawienia', 'Ustawienia', 'admin', 'settings'], ['uzytkownicy', 'Użytkownicy', 'admin', 'user-cog'],
];

// PL | EN switch (top bar and footer)
const langSwitch = () => `<span class="langsw" role="group" aria-label="Język / Language"><button type="button" data-lang="pl" class="${LANG === 'pl' ? 'on' : ''}">PL</button><button type="button" data-lang="en" class="${LANG === 'en' ? 'on' : ''}">EN</button></span>`;
document.addEventListener('click', (e) => { const b = e.target.closest('[data-lang]'); if (b && b.dataset.lang !== LANG) setLang(b.dataset.lang); });

// ---------------- start / setup screens ----------------
function startScreen(msg) {
  const user = currentUser();
  const canOd = authAvailable();
  app.innerHTML = `<div class="start"><div class="card">
    <h1><span class="mark">${ic('building-2')}</span><span>Cavemasta<span class="k">3000</span></span></h1>
    <p class="muted">Wspólna aplikacja do zarządzania mieszkaniami na wynajem. Dane są przechowywane w folderze OneDrive.</p>
    ${msg ? `<p class="neg">${h(msg)}</p>` : ''}
    <div class="choice">
    ${canOd ? (user ? `<p>Zalogowano jako <b>${h(user.name || user.username)}</b> · <a href="#" id="lo">wyloguj</a></p>
       <button class="btn p" id="own">Moje dane – folder „${h(CONFIG.ownerFolder || 'Mieszkania')}” w moim OneDrive</button>
       <div class="card" style="margin:0;padding:12px"><b>Folder udostępniony mi przez innego wspólnika</b>
         <p class="small muted" style="margin:6px 0">Wklej link do folderu, który dostałeś mailem (lub z OneDrive → Udostępnione).</p>
         <div class="bar" style="margin:0"><input id="link" class="inp" placeholder="https://1drv.ms/f/…" style="flex:1"><button class="btn p" id="shared">Połącz</button></div></div>`
      : `<button class="btn p" id="li">Zaloguj kontem Microsoft (OneDrive)</button>`)
      : `<p class="small muted">Logowanie do OneDrive nie jest jeszcze skonfigurowane (brak <code>clientId</code> w pliku <code>config.js</code> – patrz README).</p>`}
    <button class="btn" id="local">Tryb lokalny – bez OneDrive (dane tylko w tej przeglądarce)</button>
    </div></div></div>`;
  app.querySelector('#li')?.addEventListener('click', () => login());
  app.querySelector('#lo')?.addEventListener('click', (e) => { e.preventDefault(); logout(); });
  app.querySelector('#own')?.addEventListener('click', () => openOd({ mode: 'owner', folder: CONFIG.ownerFolder || 'Mieszkania' }));
  app.querySelector('#shared')?.addEventListener('click', () => {
    const v = app.querySelector('#link').value.trim();
    if (!/^https:\/\//.test(v)) return toast('Wklej pełny link zaczynający się od https://');
    const j = v.match(/#\/dolacz\/([^/]+)\/([^/?#]+)/);
    if (j) { addPlace({ driveId: decodeURIComponent(j[1]), folderId: decodeURIComponent(j[2]) }); return openOd(getLocation() || { mode: 'places' }); }
    openOd({ mode: 'shared', shareUrl: v });
  });
  app.querySelector('#local').addEventListener('click', async () => { localStorage.setItem(LS_MODE, 'local'); await store.openLocal(); afterOpen(); });
}

async function openOd(loc) {
  app.innerHTML = '<main><div class="card">Łączenie z OneDrive…</div></main>';
  try {
    const r = await store.openOneDrive(loc);
    store.myDrive = loc.mode === 'owner' && store.root ? store.root.driveId : await myDriveId();
    setLocation(loc); localStorage.setItem(LS_MODE, 'onedrive');
    if (r === 'nofile') return noFileScreen(loc);
    afterOpen();
  } catch (e) {
    console.error(e);
    startScreen(e.status === 403 || e.status === 404 ? 'Brak dostępu do folderu. Jeśli dostałeś(-aś) nowe zaproszenie do konkretnego mieszkania, otwórz link z tego e-maila. Sprawdź też, czy jesteś zalogowany(-a) na to samo konto Microsoft.' : 'Błąd połączenia: ' + e.message);
  }
}
function noFileScreen(loc) {
  app.innerHTML = `<div class="start"><div class="card"><h1>Nowy folder danych</h1>
    <p>W folderze <b>${h(store.folder?.name)}</b> nie ma jeszcze pliku <code>mieszkania-data.json</code>.</p>
    <div class="choice">
      <button class="btn p" id="imp">Wczytaj plik mieszkania-data.json z komputera (dane przeniesione ze starego Excela)</button>
      ${loc.mode === 'owner' ? '<button class="btn" id="empty">Zacznij od pustych danych</button>' : '<p class="small muted">Jeśli to folder współdzielony – poproś właściciela, aby najpierw otworzył aplikację i założył dane.</p>'}
      <button class="btn" id="back">← Wróć</button>
    </div></div></div>`;
  app.querySelector('#imp').onclick = async () => {
    const f = await pickFile('.json,application/json'); if (!f) return;
    try { await store.createRemote(JSON.parse(await f.text())); afterOpen(); toast('Dane zapisane w OneDrive'); } catch (e) { toast('Błąd: ' + e.message, 6000); }
  };
  app.querySelector('#empty')?.addEventListener('click', async () => { await store.createRemote(emptyData()); afterOpen(); });
  app.querySelector('#back').onclick = () => { setLocation(null); startScreen(); };
}

// Make sure the folder owner is on the user list of every property folder in their own OneDrive
// (first run after the users feature, after an email change, or a new property).
function ensureOwner() {
  if (store.mode !== 'onedrive' || !store.myDrive) return;
  const email = myEmail(); if (!email) return;
  const acc = currentUser() || {};
  const first = (acc.name || '').split(/\s+/)[0].toLowerCase();
  for (const st of store.stores) {
    if (!st.data || st.folder?.driveId !== store.myDrive) continue;
    const mine = (st.data.users || []).find((u) => !u.deleted && u.email === email && u.active !== false && u.role === 'owner');
    if (mine) continue;
    const partner = (st.data.settings.partners || []).find((p) => !p.deleted && ((p.email && p.email.toLowerCase() === email) || (first && p.name.toLowerCase().startsWith(first))));
    const t = nowIso();
    st.change((d) => {
      d.users = d.users || [];
      for (const u of d.users) if (u.role === 'owner' && u.email !== email && !u.deleted) { u.role = 'admin'; u.updatedAt = t; u.updatedBy = acc.name || email; }
      const ex = d.users.find((u) => u.email === email);
      if (ex) Object.assign(ex, { role: 'owner', active: true, deleted: false, updatedAt: t, updatedBy: acc.name || email });
      else d.users.push({ id: uid(), name: acc.name || email, email, role: 'owner', active: true, partnerId: partner?.id || '', createdAt: t, createdBy: acc.name || email, updatedAt: t, updatedBy: acc.name || email });
    });
  }
}
// Remember when each user last opened the app (once per day, per property; viewers have read-only OneDrive access).
function touchLastSeen() {
  if (store.mode !== 'onedrive') return;
  const e = myEmail(), today = C.todayStr();
  for (const st of store.stores) {
    if (!st.data || rankIn(st) < 2) continue;
    const u = (st.data.users || []).find((x) => !x.deleted && x.email === e && x.active !== false);
    if (u && (u.lastSeen || '').slice(0, 10) !== today) st.change((d) => { const x = d.users.find((y) => y.id === u.id); if (x) x.lastSeen = nowIso(); });
  }
}
function noAccessScreen() {
  const empty = !store.stores.some((st) => (st.data?.users || []).some((u) => !u.deleted));
  const acc = currentUser() || {};
  app.innerHTML = `<div class="start"><div class="card"><h1>${ic('lock-keyhole', 'lock')}Brak dostępu</h1>
    ${empty ? `<p>Ten folder nie ma jeszcze listy użytkowników. Właściciel folderu musi najpierw otworzyć aplikację u siebie – wtedy zostanie głównym administratorem i będzie mógł Cię dodać.</p>`
      : `<p>Jesteś zalogowany jako <b>${h(acc.name || '')}</b> (<code>${h(myEmail())}</code>), ale tego konta nie ma na liście użytkowników aplikacji albo zostało wyłączone.</p>
         <p>Poproś administratora, aby dodał dokładnie ten adres e-mail w zakładce <b>Użytkownicy</b>.</p>`}
    <div class="choice"><button class="btn" id="lo">Zaloguj innym kontem</button><button class="btn" id="src">Zmień źródło danych</button></div></div></div>`;
  app.querySelector('#lo').onclick = () => { localStorage.removeItem(LS_MODE); logout(); };
  app.querySelector('#src').onclick = () => { setLocation(null); localStorage.removeItem(LS_MODE); location.hash = ''; location.reload(); };
}

function afterOpen() {
  ensureOwner();
  touchLastSeen();
  if (!location.hash || location.hash === '#') location.hash = '#/pulpit';
  render();
}

// ---------------- layout ----------------
function syncBadge() {
  const s = store.status;
  const t = store.lastSync ? store.lastSync.toLocaleTimeString('pl-PL', { hour: '2-digit', minute: '2-digit' }) : '';
  const map = {
    local: ['', 'Tryb lokalny', 'hard-drive'], synced: ['ok', `OneDrive ${t}`, 'cloud-check'], syncing: ['wait', 'Zapisywanie…', 'loader'], pending: ['wait', 'Zmiany czekają…', 'loader'],
    error: ['err', 'Błąd zapisu – kliknij, aby ponowić', 'cloud-alert'], offline: ['err', 'Offline – zapisze się po połączeniu', 'cloud-off'], idle: ['', ''], nofile: ['', ''],
  };
  const [c, txt, i] = map[s] || ['', s];
  return txt ? `<span class="sync ${c}" id="sync" title="${h(store.error || '')}">${i ? ic(i) : ''}${h(txt)}</span>` : '<span id="sync"></span>';
}
function years() {
  const ys = new Set(C.live(store.data.transactions).map((t) => +t.date.slice(0, 4)));
  ys.add(new Date().getFullYear()); ys.add(ui.year);
  return [...ys].sort((a, b) => b - a);
}
function shell(route) {
  return `<header class="top"><div class="row1"><h1 class="brand"><span class="mark">${ic('building-2')}</span><span>Cavemasta<span class="k">3000</span></span></h1>
    <div class="sel">
      <select id="aptSel"><option value="">Wszystkie mieszkania</option>${apts().map((a) => `<option value="${a.id}"${ui.aptId === a.id ? ' selected' : ''}>${h(a.name)}</option>`).join('')}</select>
      <select id="yearSel">${years().map((y) => `<option${y === ui.year ? ' selected' : ''}>${y}</option>`).join('')}</select>
      ${langSwitch()}${syncBadge()}${store.mode === 'onedrive' && me() ? `<span class="who" title="${h(myEmail())}">${ic('user-round')}<b>${h(me().name.split(' ')[0])}</b> · ${h(ROLES[me().role]?.label.split(' ')[0] || '')}</span>` : ''}
    </div></div>
    <nav class="tabs">${TABS.filter((t) => !t[2] || isAdmin()).map(([k, l, , i]) => `<a href="#/${k}" class="${route === k || (route === 'rozliczenie' && k === 'rozliczenia') ? 'on' : ''}">${ic(i)}${l}</a>`).join('')}</nav></header>
    <main id="main"></main>`;
}

function render() {
  if (!store.data) return;
  if (!me()) { document.body.classList.remove('ro'); return noAccessScreen(); }
  if (ui.aptId && !apts().some((a) => a.id === ui.aptId)) { ui.aptId = ''; saveUi(); } // property no longer visible
  document.body.classList.toggle('ro', ui.aptId ? !canEditApt(ui.aptId) : !canEdit());
  if (store.mode === 'onedrive') store.readOnlyFn = (st) => rankIn(st) < 2;
  const [path, query] = (location.hash.slice(2) || 'pulpit').split('?');
  let [route, id] = path.split('/');
  if ((route === 'ustawienia' || route === 'uzytkownicy') && !isAdmin()) route = 'pulpit';
  const keepScroll = render._last === location.hash ? window.scrollY : 0;
  render._last = location.hash;
  app.innerHTML = shell(route);
  app.querySelector('#aptSel').onchange = (e) => { ui.aptId = e.target.value; saveUi(); render(); };
  app.querySelector('#yearSel').onchange = (e) => { ui.year = +e.target.value; saveUi(); render(); };
  bindSync();
  const main = app.querySelector('#main');
  if (!C.live(store.data.apartments).length && route !== 'ustawienia' && route !== 'uzytkownicy') {
    main.innerHTML = `<div class="card"><h2>Witaj!</h2><p>Zacznij od dodania wspólników i mieszkania w <a href="#/ustawienia">Ustawieniach</a>.</p></div>`;
    return;
  }
  const views = {
    pulpit: viewDashboard, transakcje: viewTransactions, faktury: viewInvoices, liczniki: viewMeters, rozliczenia: viewSettlements,
    umowy: viewLeases, wspolnicy: viewPartners, uzytkownicy: viewUsers, ustawienia: (r) => viewSettings(r, { resetLocation }),
    rozliczenie: (r) => viewSettlementEditor(r, id, new URLSearchParams(query || '')),
  };
  try { (views[route] || viewDashboard)(main); } catch (e) { console.error(e); main.innerHTML = `<div class="card neg">Błąd widoku: ${h(e.message)}</div>`; }
  if (keepScroll) window.scrollTo(0, keepScroll);
}
function bindSync() {
  const el = app.querySelector('#sync');
  if (el) el.onclick = () => { if (store.status === 'error' || store.status === 'offline') store.push(); };
}
setRender(render);

async function resetLocation() {
  if (!confirm('Odłączyć to urządzenie od obecnego źródła danych? (Dane w OneDrive zostają nietknięte.)')) return;
  setLocation(null); localStorage.removeItem(LS_MODE);
  if (store.mode === 'onedrive' && confirm('Wylogować też z konta Microsoft?')) { await logout(); return; }
  location.hash = ''; location.reload();
}

// re-render on data change, but not while the user is typing in a dialog or the settlement editor
store.on((kind) => {
  if (kind === 'status') { const el = app.querySelector('#sync'); if (el) { el.outerHTML = syncBadge(); bindSync(); } return; }
  if (kind === 'data') {
    if (document.querySelector('#modal .modal')) { render._pending = true; return; }
    if (location.hash.startsWith('#/rozliczenie/')) return; // editor keeps its own draft
    render();
  }
});
new MutationObserver(() => { if (render._pending && !document.querySelector('#modal .modal')) { render._pending = false; render(); } }).observe(document.getElementById('modal'), { childList: true });
window.addEventListener('hashchange', render);

// version label (from the VERSION file, see CLAUDE.md)
fetch('VERSION', { cache: 'no-store' }).then((r) => (r.ok ? r.text() : '')).then((v) => { v = v.trim(); if (v) document.getElementById('ver').innerHTML = `<span>Cavemasta 3000 · v${v}</span>${langSwitch()}`; }).catch(() => { });

startDecor(app, document.getElementById('modal'));

// ---------------- boot ----------------
(async function boot() {
  try { await initAuth(); } catch (e) { console.error(e); }
  // invitation link: #/dolacz/<driveId>/<folderId> – remember the property and open it
  const j = location.hash.match(/^#\/dolacz\/([^/]+)\/([^/?#]+)/);
  if (j) {
    addPlace({ driveId: decodeURIComponent(j[1]), folderId: decodeURIComponent(j[2]) });
    if (!getLocation()) setLocation({ mode: 'places' });
    localStorage.setItem(LS_MODE, 'onedrive');
    history.replaceState(null, '', location.pathname + '#/pulpit');
  }
  const mode = localStorage.getItem(LS_MODE);
  const loc = getLocation();
  if (mode === 'local') { await store.openLocal(); return afterOpen(); }
  if (mode === 'onedrive' && loc && currentUser()) return openOd(loc);
  startScreen();
})();
window.addEventListener('beforeunload', (e) => { if (store.mode === 'onedrive' && store.dirty) { e.preventDefault(); e.returnValue = ''; } });
