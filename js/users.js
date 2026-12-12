// User management (admins): who has which role in which property.
// Each property lives in its own OneDrive folder with its own user list; a role here = an entry in that folder's list
// + a real OneDrive permission on that folder (edit or view). OneDrive enforces who can open which property.
import * as C from './calc.js';
import { h, openForm, toast } from './ui.js';
import { store, D, partners, upsertIn, ROLES, me, myEmail, roleIn, rankIn, isAdmin, rerender } from './ctx.js';
import { joinLink } from './workspace.js';
import { folderPermissions, Store } from './store.js';

const live = C.live;
const fmtDT = (iso) => (iso ? new Date(iso).toLocaleString('pl-PL', { dateStyle: 'short', timeStyle: 'short' }) : '');
const partnerName = (id) => partners().find((p) => p.id === id)?.name || '';
const OD = () => store.mode === 'onedrive';
let permCache = null; // Map folderId -> permissions, plus 'root'

// properties I administer (columns)
const adminStores = () => store.stores.filter((st) => st.data && rankIn(st) >= 3);
const label = (st) => store.aptsOf(st).map((a) => a.name).join(', ') || st.folder?.name || 'Dane';
const ownerIn = (st) => roleIn(st) === 'owner';
// people (rows), grouped by email across the properties I administer
function people() {
  const map = new Map();
  for (const st of adminStores()) for (const u of live(st.data.users || [])) {
    const p = map.get(u.email) || { email: u.email, name: u.name, partnerId: u.partnerId || '', lastSeen: '', recs: new Map() };
    p.recs.set(st, u);
    if (u.active !== false) { p.name = u.name || p.name; p.partnerId = u.partnerId || p.partnerId; }
    if ((u.lastSeen || '') > p.lastSeen) p.lastSeen = u.lastSeen;
    map.set(u.email, p);
  }
  return [...map.values()];
}
const activeRole = (p, st) => { const u = p.recs.get(st); return u && u.active !== false ? u.role : ''; };

export function viewUsers(root) {
  if (!isAdmin()) { root.innerHTML = '<div class="card">Ten widok jest dostępny tylko dla administratorów.</div>'; return; }
  const cols = adminStores();
  const all = people();
  const act = all.filter((p) => cols.some((st) => activeRole(p, st))).sort((a, b) => (Math.max(...cols.map((st) => ROLES[activeRole(b, st)]?.rank || 0)) - Math.max(...cols.map((st) => ROLES[activeRole(a, st)]?.rank || 0))) || a.name.localeCompare(b.name));
  const inactive = all.filter((p) => !act.includes(p));
  const meE = myEmail();
  const cell = (p, st) => {
    const r = activeRole(p, st), u = p.recs.get(st);
    if (r === 'owner') return `<span class="chip ok">${h(ROLES.owner.label)}</span>`;
    const locked = r === 'admin' && !ownerIn(st);
    const opts = [['', '— brak dostępu —'], ['viewer', ROLES.viewer.label], ['editor', ROLES.editor.label], ...(ownerIn(st) || r === 'admin' ? [['admin', ROLES.admin.label]] : [])];
    let acc = '';
    if (permCache && r) {
      const ps = permCache.get(st.folder?.folderId) || [];
      const pm = ps.find((x) => (u?.permissionId && x.id === u.permissionId) || (x.email && x.email === p.email));
      acc = !pm ? '<span class="chip bad">brak dostępu w OneDrive</span>' : (pm.roles.includes('write') !== (ROLES[r].share === 'write')) ? '<span class="chip warn">niezgodne z rolą</span>' : '';
    }
    return `<select class="inp rolesel" data-st="${store.stores.indexOf(st)}" data-email="${h(p.email)}" ${locked ? 'disabled title="Administratora może zmienić tylko właściciel"' : ''}>${opts.map(([k, l]) => `<option value="${k}"${k === r ? ' selected' : ''}>${h(l)}</option>`).join('')}</select>${acc ? '<div>' + acc + '</div>' : ''}`;
  };
  root.innerHTML = `
  ${migrationCard()}
  <div class="card"><h2>Użytkownicy<span class="sp"></span>${OD() ? '<button class="btn" id="perm">Sprawdź udostępnienia OneDrive</button>' : ''}<button class="btn p" id="add">+ Dodaj użytkownika</button></h2>
    <p class="small muted" style="margin-top:0">Każde mieszkanie ma osobny folder w OneDrive i osobną listę osób. Wybierz rolę w kolumnie mieszkania – aplikacja wyśle zaproszenie do tego folderu (albo odbierze dostęp). Osoba widzi tylko mieszkania, w których ma rolę.</p>
    <div class="tw"><table class="umx"><thead><tr><th>Osoba</th><th>Wspólnik</th>${cols.map((st) => `<th>${h(label(st))}</th>`).join('')}<th>Ostatnio</th></tr></thead><tbody>
    ${act.map((p) => `<tr><td class="click" data-person="${h(p.email)}"><b>${h(p.name)}</b>${p.email === meE ? ' <span class="chip">to Ty</span>' : ''}<div class="small muted">${h(p.email)}</div></td><td>${h(partnerName(p.partnerId))}</td>${cols.map((st) => `<td>${cell(p, st)}</td>`).join('')}<td class="small muted">${h(fmtDT(p.lastSeen))}</td></tr>`).join('')}
    </tbody></table></div>
    ${inactive.length ? `<details style="margin-top:10px"><summary class="small">Nieaktywni (${inactive.length})</summary><table><tbody>${inactive.map((p) => `<tr class="click" data-person="${h(p.email)}"><td>${h(p.name)}</td><td>${h(p.email)}</td></tr>`).join('')}</tbody></table></details>` : ''}
  </div>
  ${OD() && cols.length ? `<div class="card"><h2>Linki do aplikacji dla mieszkań</h2>
    <p class="small muted" style="margin-top:0">Zaproszenie e-mail zawiera już ten link. Możesz go też wysłać ręcznie – osoba z dostępem do folderu otworzy nim mieszkanie w aplikacji.</p>
    <table><tbody>${cols.map((st, i) => `<tr><td><b>${h(label(st))}</b><div class="small muted">folder: ${h(st.folder?.name || '')}</div></td><td><button class="btn s" data-copy="${i}">Kopiuj link</button></td></tr>`).join('')}</tbody></table></div>` : ''}
  <div class="card ${permCache ? '' : 'hidden'}" id="permCard"><h2>Kto ma dostęp do folderów w OneDrive</h2><div id="permBox"></div></div>
  <div class="card"><h2>Role</h2><table class="small"><tbody>
    <tr><td><b>Właściciel (główny admin)</b></td><td>Właściciel folderów w OneDrive. Wszystko we wszystkich swoich mieszkaniach, w tym administratorzy i nowe mieszkania. Nie można go usunąć.</td></tr>
    <tr><td><b>Administrator</b></td><td>W danym mieszkaniu: wszystko oprócz zmian właściciela i innych administratorów – osoby, ustawienia, wspólnicy, kategorie, dane.</td></tr>
    <tr><td><b>Edytor</b></td><td>W danym mieszkaniu: wpisuje i poprawia transakcje, faktury, odczyty, umowy i rozliczenia.</td></tr>
    <tr><td><b>Tylko podgląd</b></td><td>W danym mieszkaniu: widzi wszystko, niczego nie zmienia. W OneDrive dostęp tylko do odczytu.</td></tr>
    <tr><td><b>— brak dostępu —</b></td><td>Mieszkanie jest dla tej osoby niewidoczne – OneDrive nie pozwala otworzyć jego folderu.</td></tr>
  </tbody></table></div>
  <div class="card"><h2>Historia zmian (ostatnie 60)</h2>${historyHtml()}</div>`;

  root.querySelector('#add').onclick = () => personForm(null, cols);
  root.querySelectorAll('[data-person]').forEach((el) => (el.onclick = () => personForm(all.find((p) => p.email === el.dataset.person), cols)));
  root.querySelectorAll('.rolesel').forEach((sel) => (sel.onchange = async () => {
    const st = store.stores[+sel.dataset.st]; const p = all.find((x) => x.email === sel.dataset.email);
    sel.disabled = true;
    try { await setRole(st, p, sel.value); toast('Zapisano'); } catch (e) { toast('Błąd: ' + e.message, 6000); }
    rerender();
  }));
  root.querySelectorAll('[data-copy]').forEach((b) => (b.onclick = async () => {
    const link = joinLink(cols[+b.dataset.copy].folder);
    try { await navigator.clipboard.writeText(link); toast('Link skopiowany'); } catch { prompt('Link:', link); }
  }));
  const pb = root.querySelector('#perm');
  if (pb) pb.onclick = async () => {
    pb.disabled = true; pb.textContent = 'Sprawdzanie…';
    try {
      permCache = new Map();
      for (const st of cols) permCache.set(st.folder.folderId, await st.listPermissions());
      if (store.container && store.root && ownerIn(cols[0] || {})) permCache.set('root', await folderPermissions(store.root));
      viewUsers(root);
    } catch (e) { toast('Błąd: ' + e.message, 6000); pb.disabled = false; permCache = null; }
  };
  if (permCache) drawPerms(root.querySelector('#permBox'), root, cols, all);
  const mb = root.querySelector('#split');
  if (mb) mb.onclick = () => runSplit(mb);
}

// set one person's role in one property: user list entry + OneDrive permission on that property's folder
async function setRole(st, p, newRole, opts = {}) {
  const u = p.recs?.get(st); const cur = u && u.active !== false ? u.role : '';
  if (cur === 'owner') throw new Error('Właściciela nie można zmienić.');
  if ((newRole === 'admin' || cur === 'admin') && !ownerIn(st)) throw new Error('Administratorów może zmieniać tylko właściciel.');
  if (newRole === cur) return;
  const share = newRole ? ROLES[newRole].share : null;
  if (!newRole) { // remove access
    let pid = u?.permissionId;
    if (OD()) {
      try { if (!pid) pid = (await st.listPermissions()).find((x) => x.email === p.email)?.id; if (pid) await st.removePermission(pid); }
      catch (e) { toast('Nie udało się odebrać dostępu w OneDrive: ' + e.message + ' – zrób to ręcznie w OneDrive.', 8000); }
    }
    upsertIn(st, 'users', { ...u, active: false, permissionId: null });
    return;
  }
  const rec = { ...(u || {}), name: opts.name || p.name, email: p.email, partnerId: opts.partnerId ?? p.partnerId ?? '', role: newRole, active: true };
  if (OD()) {
    if (!cur) { // new in this property → invite to its folder
      if (opts.invite !== false) {
        try {
          const msg = (opts.message ? opts.message + '\n\n' : '') + `Cavemasta 3000 – ${label(st)}: ${joinLink(st.folder)}`;
          const pm = await st.invite(p.email, share, msg, true);
          if (pm) rec.permissionId = pm.id; rec.invitedAt = new Date().toISOString();
          toast('Zaproszenie wysłane do ' + p.email, 4000);
        } catch (e) { toast('Nie udało się wysłać zaproszenia: ' + e.message, 7000); if (!confirm('Dodać użytkownika mimo to (bez dostępu do OneDrive)?')) return; }
      }
    } else if (ROLES[cur].share !== share) {
      try {
        let pid = rec.permissionId; if (!pid) pid = (await st.listPermissions()).find((x) => x.email === p.email)?.id;
        if (pid) await st.setPermissionRole(pid, share); else { const pm = await st.invite(p.email, share, '', false); if (pm) rec.permissionId = pm.id; }
      } catch (e) { toast('Rola w aplikacji zmieniona, ale nie udało się zmienić uprawnienia w OneDrive: ' + e.message, 7000); }
    }
  }
  upsertIn(st, 'users', rec);
}

function personForm(p, cols) {
  const isNew = !p;
  p = p || { email: '', name: '', partnerId: '', recs: new Map() };
  const fields = [
    { k: 'name', label: 'Imię i nazwisko', req: true },
    { k: 'email', label: 'E-mail konta Microsoft', req: true, help: 'Dokładnie ten adres, którym osoba loguje się do Microsoft / OneDrive.' },
    { k: 'partnerId', label: 'Wspólnik (opcjonalnie)', type: 'select', options: [['', '— nie jest wspólnikiem —'], ...partners().map((x) => [x.id, x.name])] },
  ];
  const vals = { name: p.name, email: p.email, partnerId: p.partnerId };
  cols.forEach((st, i) => {
    const r = activeRole(p, st);
    if (r === 'owner') return;
    const opts = [['', '— brak dostępu —'], ['viewer', ROLES.viewer.label], ['editor', ROLES.editor.label], ...(ownerIn(st) ? [['admin', ROLES.admin.label]] : [])];
    fields.push({ k: 'r' + i, label: label(st), type: 'select', options: opts });
    vals['r' + i] = r;
  });
  if (OD()) {
    fields.push({ k: 'invite', label: 'OneDrive', type: 'checkbox', text: 'Wyślij zaproszenie do folderu w OneDrive (e-mail od Microsoft)', dflt: true });
    fields.push({ k: 'message', label: 'Wiadomość w zaproszeniu', full: true, dflt: 'Cześć! Zapraszam do aplikacji Cavemasta 3000 (nasze mieszkania).' });
  }
  const isOwnerPerson = cols.some((st) => activeRole(p, st) === 'owner');
  openForm({
    title: isNew ? 'Nowy użytkownik' : p.name, values: vals, fields, submitText: isNew ? 'Dodaj' : 'Zapisz',
    onOpen: (form) => { if (!isNew) form.elements.email.readOnly = true; },
    onSubmit: async (v) => {
      v.email = v.email.toLowerCase().trim();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)) { toast('Wpisz poprawny e-mail.'); return false; }
      if (isNew && people().some((x) => x.email === v.email)) { toast('Ten e-mail jest już na liście (sprawdź też nieaktywnych).'); return false; }
      const person = { ...p, email: v.email, name: v.name, partnerId: v.partnerId };
      for (const [i, st] of cols.entries()) {
        const u = p.recs.get(st);
        if (u && activeRole(p, st) === 'owner') { upsertIn(st, 'users', { ...u, name: v.name, partnerId: v.partnerId }); continue; }
        const want = v['r' + i] ?? '';
        if (want !== activeRole(p, st)) await setRole(st, person, want, { name: v.name, partnerId: v.partnerId, invite: v.invite, message: v.message });
        else if (u && (u.name !== v.name || (u.partnerId || '') !== v.partnerId)) upsertIn(st, 'users', { ...u, name: v.name, partnerId: v.partnerId });
      }
    },
    onDelete: isNew || isOwnerPerson ? null : async () => {
      for (const st of cols) if (activeRole(p, st)) { try { await setRole(st, p, ''); } catch (e) { toast(e.message, 5000); } }
      permCache = null; toast(`${p.name} – dostęp wyłączony`);
    },
  });
  const del = document.querySelector('#modal [data-x=del]');
  if (del) del.textContent = 'Dezaktywuj i odbierz dostęp';
}

function drawPerms(box, root, cols, all) {
  const rows = [];
  const rootPs = permCache.get('root');
  if (rootPs) for (const x of rootPs.filter((x) => !x.owner && !x.inherited)) rows.push({ where: 'Folder główny (wszystkie mieszkania!)', st: null, x, warn: true });
  for (const st of cols) for (const x of (permCache.get(st.folder.folderId) || []).filter((x) => !x.inherited)) rows.push({ where: label(st), st, x });
  box.innerHTML = `<div class="tw"><table><thead><tr><th>Folder</th><th>Osoba / link</th><th>Uprawnienie</th><th>Na liście użytkowników</th><th></th></tr></thead><tbody>
  ${rows.map(({ where, st, x, warn }, i) => {
    const p = x.email && all.find((q) => q.email === x.email);
    const known = st && p && activeRole(p, st);
    const who = x.link ? `Link „${x.linkType === 'edit' ? 'edycja' : 'podgląd'}” (${x.linkScope === 'anonymous' ? 'każdy z linkiem' : x.linkScope})` : `${h(x.name)} ${x.email ? `<span class="muted small">${h(x.email)}</span>` : ''}`;
    return `<tr><td>${warn ? `<span class="chip bad">${h(where)}</span>` : h(where)}</td><td>${who}</td><td>${x.owner ? 'właściciel' : x.roles.includes('write') ? 'może edytować' : 'może wyświetlać'}</td>
      <td>${x.owner ? '' : known ? `<span class="chip ok">${h(p.name)}</span>` : '<span class="chip bad">nie</span>'}</td>
      <td>${x.owner ? '' : `<button class="btn s d" data-revoke="${i}">Odbierz dostęp</button>`}</td></tr>`;
  }).join('') || '<tr><td colspan="5" class="muted">Brak udostępnień.</td></tr>'}</tbody></table></div>
  <p class="small muted">Osoby z dostępem w OneDrive, których nie ma na liście, i tak nie otworzą aplikacji – ale mogą otworzyć pliki w OneDrive. Linki „każdy z linkiem” najlepiej usunąć. Udostępnienie folderu głównego daje dostęp do wszystkich mieszkań.</p>`;
  box.querySelectorAll('[data-revoke]').forEach((b) => (b.onclick = async () => {
    const r = rows[+b.dataset.revoke];
    if (!confirm('Odebrać ten dostęp do folderu w OneDrive?')) return;
    try {
      const holder = r.st || Object.assign(new Store(), { mode: 'onedrive', folder: store.root });
      await holder.removePermission(r.x.id);
      permCache = null; toast('Dostęp odebrany'); root.querySelector('#perm')?.click();
    } catch (e) { toast('Błąd: ' + e.message, 6000); }
  }));
}

// ---- one-time split of the shared data file into one folder per property (owner, legacy layout)
function migrationCard() {
  if (!store.legacy || roleIn(store.stores[0]) !== 'owner') return '';
  const apts = store.aptsOf(store.stores[0]);
  return `<div class="card mig"><h2>Osobny folder i dostęp dla każdego mieszkania</h2>
    <p>Teraz wszystkie mieszkania są w jednym pliku w folderze <b>${h(store.root?.name || '')}</b> – kto ma dostęp do folderu, widzi wszystko. Po podziale każde mieszkanie dostanie własny folder w OneDrive i własną listę osób.</p>
    <ol class="small">
      <li>Kopia całych danych w <code>Kopie/</code>.</li>
      <li>Nowe foldery: ${apts.map((a) => `<b>${h(a.name)}</b>`).join(', ')} – z danymi, załącznikami${apts.length > 1 ? ' (nowymi)' : ''} i obecną listą osób.</li>
      <li>Osoby z listy dostają zaproszenia e-mail do folderów swoich mieszkań (z linkiem do aplikacji).</li>
      <li>Dostęp do folderu głównego zostaje odebrany – potem w tabeli wybierzesz, kto widzi które mieszkanie.</li>
      <li>Stary wspólny plik zostaje jako archiwum (zmieniona nazwa).</li>
    </ol>
    <button class="btn p" id="split">Podziel na osobne foldery</button></div>`;
}
async function runSplit(btn) {
  if (!confirm('Podzielić dane na osobne foldery dla każdego mieszkania? Osoby z listy dostaną nowe zaproszenia, a dostęp do folderu głównego zostanie odebrany.')) return;
  btn.disabled = true;
  try {
    const report = await store.splitProperties((m) => { btn.textContent = m; });
    openForm({
      title: 'Gotowe – dane podzielone', fields: [], submitText: 'Otwórz ponownie',
      extra: `<div class="f full small">${report.map((l) => `<div>${h(l)}</div>`).join('')}</div>`,
      onSubmit: () => { location.reload(); },
    });
  } catch (e) { toast('Błąd: ' + e.message, 8000); btn.disabled = false; btn.textContent = 'Podziel na osobne foldery'; }
}

const COLL_LABEL = { transactions: 'Transakcja', invoices: 'Faktura', readings: 'Odczyt', leases: 'Umowa', settlements: 'Rozliczenie', tariffs: 'Cennik',
  apartments: 'Mieszkanie', categories: 'Kategoria', meters: 'Licznik', providers: 'Dostawca', users: 'Użytkownik' };
function describe(coll, r) {
  switch (coll) {
    case 'transactions': return `${r.date} · ${r.category} · ${r.description} · ${Number(r.amount || 0).toFixed(2)} zł`;
    case 'invoices': return `${r.vendor} ${r.number || ''} · ${Number(r.amount || 0).toFixed(2)} zł`;
    case 'readings': return `${r.date} · stan ${r.value}`;
    case 'leases': return `${r.tenant} ${r.start || ''}–${r.end || ''}`;
    case 'settlements': return `${r.tenant || ''} ${r.from}–${r.to}`;
    case 'users': return `${r.name} (${ROLES[r.role]?.label || r.role})${r.active === false ? ' – wyłączony' : ''}`;
    default: return r.name || r.label || r.id;
  }
}
function historyHtml() {
  const d = D(); const rows = [];
  for (const c of Object.keys(COLL_LABEL)) for (const r of d[c] || []) if (r.updatedAt && r.updatedBy && r.updatedBy !== 'import') rows.push({ c, r });
  rows.sort((a, b) => b.r.updatedAt.localeCompare(a.r.updatedAt));
  const top = rows.slice(0, 60);
  if (!top.length) return '<p class="muted">Brak zmian od momentu importu danych.</p>';
  return `<div class="tw" style="max-height:420px;overflow:auto"><table><thead><tr><th>Kiedy</th><th>Kto</th><th>Co</th><th>Opis</th></tr></thead><tbody>
  ${top.map(({ c, r }) => `<tr><td class="nw small">${h(fmtDT(r.updatedAt))}</td><td>${h(r.updatedBy)}</td><td>${h(COLL_LABEL[c])}${r.deleted ? ' <span class="chip bad">usunięto</span>' : r.createdBy && r.updatedAt && r.createdBy === r.updatedBy && !r._edited ? '' : ''}</td><td class="small">${h(describe(c, r))}</td></tr>`).join('')}
  </tbody></table></div>`;
}
