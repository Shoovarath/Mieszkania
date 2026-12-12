// User management (admins only): app roles + real OneDrive folder permissions + change history.
import * as C from './calc.js';
import { h, openForm, toast } from './ui.js';
import { store, D, partners, upsert, ROLES, users, me, isOwner, isAdmin, rerender } from './ctx.js';

const live = C.live;
const fmtDT = (iso) => (iso ? new Date(iso).toLocaleString('pl-PL', { dateStyle: 'short', timeStyle: 'short' }) : '');
const partnerName = (id) => partners().find((p) => p.id === id)?.name || '';
let permCache = null; // last OneDrive permission list

export function viewUsers(root) {
  if (!isAdmin()) { root.innerHTML = '<div class="card">Ten widok jest dostępny tylko dla administratorów.</div>'; return; }
  const list = users().filter((u) => u.active !== false).sort((a, b) => (ROLES[b.role]?.rank || 0) - (ROLES[a.role]?.rank || 0) || a.name.localeCompare(b.name));
  const inactive = live(D().users || []).filter((u) => u.active === false);
  const access = (u) => {
    if (u.role === 'owner') return '<span class="chip ok">właściciel folderu</span>';
    if (!permCache) return u.permissionId ? '<span class="chip ok">zaproszony</span>' : '<span class="chip warn">brak zaproszenia</span>';
    const p = permCache.find((p) => (u.permissionId && p.id === u.permissionId) || (u.email && p.email === u.email));
    if (!p) return '<span class="chip bad">brak dostępu w OneDrive</span>';
    const rw = p.roles.includes('write');
    const want = ROLES[u.role].share === 'write';
    return rw === want ? `<span class="chip ok">${rw ? 'może edytować' : 'może wyświetlać'}</span>` : `<span class="chip warn">OneDrive: ${rw ? 'edycja' : 'podgląd'} – niezgodne z rolą</span>`;
  };
  root.innerHTML = `
  <div class="card"><h2>Użytkownicy<span class="sp"></span>${store.mode === 'onedrive' ? '<button class="btn" id="perm">Sprawdź udostępnienia OneDrive</button>' : ''}<button class="btn p" id="add">+ Dodaj użytkownika</button></h2>
    <p class="small muted" style="margin-top:0">Tylko osoby z tej listy mogą otworzyć aplikację. Dodanie osoby wysyła jej zaproszenie do folderu w OneDrive (edycja lub tylko podgląd – zgodnie z rolą). Dezaktywacja odbiera dostęp do folderu.</p>
    <div class="tw"><table><thead><tr><th>Osoba</th><th>E-mail (konto Microsoft)</th><th>Rola</th><th>Wspólnik</th><th>Dostęp do OneDrive</th><th>Ostatnio</th></tr></thead><tbody>
    ${list.map((u) => `<tr class="click" data-u="${u.id}"><td><b>${h(u.name)}</b>${u.email === me()?.email ? ' <span class="chip">to Ty</span>' : ''}</td><td>${h(u.email)}</td>
      <td><span class="chip ${u.role === 'owner' ? 'ok' : ''}">${h(ROLES[u.role]?.label || u.role)}</span></td><td>${h(partnerName(u.partnerId))}</td><td>${access(u)}</td><td class="small muted">${h(fmtDT(u.lastSeen))}</td></tr>`).join('')}
    </tbody></table></div>
    ${inactive.length ? `<details style="margin-top:10px"><summary class="small">Nieaktywni (${inactive.length})</summary><table><tbody>${inactive.map((u) => `<tr class="click" data-u="${u.id}"><td>${h(u.name)}</td><td>${h(u.email)}</td><td class="small muted">wyłączony ${h(fmtDT(u.updatedAt))}</td></tr>`).join('')}</tbody></table></details>` : ''}
  </div>
  <div class="card ${permCache ? '' : 'hidden'}" id="permCard"><h2>Kto ma dostęp do folderu w OneDrive</h2><div id="permBox"></div></div>
  <div class="card"><h2>Role</h2><table class="small"><tbody>
    <tr><td><b>Właściciel (główny admin)</b></td><td>Wszystko, w tym zarządzanie administratorami. Tylko jeden – właściciel folderu w OneDrive. Nie można go usunąć.</td></tr>
    <tr><td><b>Administrator</b></td><td>Wszystko oprócz zmian właściciela i innych administratorów: użytkownicy, mieszkania, wspólnicy, kategorie, dane.</td></tr>
    <tr><td><b>Edytor</b></td><td>Wpisuje i poprawia transakcje, faktury, odczyty, umowy i rozliczenia. Bez ustawień i użytkowników.</td></tr>
    <tr><td><b>Tylko podgląd</b></td><td>Widzi wszystko, niczego nie zmienia. W OneDrive dostaje dostęp tylko do odczytu.</td></tr>
  </tbody></table></div>
  <div class="card"><h2>Historia zmian (ostatnie 60)</h2>${historyHtml()}</div>`;
  root.querySelector('#add').onclick = () => userForm();
  root.querySelectorAll('[data-u]').forEach((tr) => (tr.onclick = () => userForm(C.byId(D().users, tr.dataset.u))));
  const pb = root.querySelector('#perm');
  if (pb) pb.onclick = async () => { pb.disabled = true; pb.textContent = 'Sprawdzanie…'; try { permCache = await store.listPermissions(); viewUsers(root); } catch (e) { toast('Błąd: ' + e.message, 6000); pb.disabled = false; } };
  if (permCache) drawPerms(root.querySelector('#permBox'), root);
}

function drawPerms(box, root) {
  const known = users();
  const rows = permCache.filter((p) => !p.inherited);
  box.innerHTML = `<div class="tw"><table><thead><tr><th>Osoba / link</th><th>Uprawnienie</th><th>Na liście użytkowników</th><th></th></tr></thead><tbody>
  ${rows.map((p) => {
    const u = known.find((u) => u.permissionId === p.id || (p.email && u.email === p.email));
    const who = p.link ? `Link „${p.linkType === 'edit' ? 'edycja' : 'podgląd'}” (${p.linkScope === 'anonymous' ? 'każdy z linkiem' : p.linkScope})` : `${h(p.name)} ${p.email ? `<span class="muted small">${h(p.email)}</span>` : ''}`;
    return `<tr><td>${who}</td><td>${p.owner ? 'właściciel' : p.roles.includes('write') ? 'może edytować' : 'może wyświetlać'}</td>
      <td>${p.owner ? '' : u ? `<span class="chip ok">${h(u.name)}</span>` : '<span class="chip bad">nie</span>'}</td>
      <td>${p.owner ? '' : `${!u && !p.link && p.email ? `<button class="btn s" data-adopt="${h(p.id)}">Dodaj jako użytkownika</button> ` : ''}<button class="btn s d" data-revoke="${h(p.id)}">Odbierz dostęp</button>`}</td></tr>`;
  }).join('') || '<tr><td colspan="4" class="muted">Brak udostępnień.</td></tr>'}</tbody></table></div>
  <p class="small muted">Osoby z dostępem w OneDrive, których nie ma na liście, i tak nie otworzą aplikacji – ale mogą otworzyć pliki w OneDrive. Linki „każdy z linkiem” najlepiej usunąć.</p>`;
  box.querySelectorAll('[data-revoke]').forEach((b) => (b.onclick = async () => {
    if (!confirm('Odebrać ten dostęp do folderu w OneDrive?')) return;
    try { await store.removePermission(b.dataset.revoke); permCache = await store.listPermissions(); toast('Dostęp odebrany'); viewUsers(root); } catch (e) { toast('Błąd: ' + e.message, 6000); }
  }));
  box.querySelectorAll('[data-adopt]').forEach((b) => (b.onclick = () => {
    const p = permCache.find((x) => x.id === b.dataset.adopt);
    userForm(null, { name: p.name, email: p.email, role: p.roles.includes('write') ? 'editor' : 'viewer', permissionId: p.id });
  }));
}

function userForm(u, preset = {}) {
  const isNew = !u;
  u = u || { role: 'editor', active: true, ...preset };
  const self = me();
  const editingOwner = u.role === 'owner';
  const mayTouch = isNew || (!editingOwner && (isOwner() || u.role !== 'admin')) || (editingOwner && isOwner());
  const roleOpts = Object.entries(ROLES).filter(([k]) => k !== 'owner' && (isOwner() || k !== 'admin')).map(([k, r]) => [k, r.label]);
  const fields = [
    { k: 'name', label: 'Imię i nazwisko', req: true },
    { k: 'email', label: 'E-mail konta Microsoft', req: true, help: 'Dokładnie ten adres, którym osoba loguje się do Microsoft / OneDrive.' },
  ];
  if (!editingOwner) fields.push({ k: 'role', label: 'Rola', type: 'select', options: roleOpts });
  fields.push({ k: 'partnerId', label: 'Wspólnik (opcjonalnie)', type: 'select', options: [['', '— nie jest wspólnikiem —'], ...partners().map((p) => [p.id, p.name])] });
  if (isNew && store.mode === 'onedrive' && !u.permissionId) fields.push({ k: 'invite', label: 'OneDrive', type: 'checkbox', text: 'Wyślij zaproszenie do folderu w OneDrive (e-mail od Microsoft)', dflt: true });
  if (isNew) fields.push({ k: 'message', label: 'Wiadomość w zaproszeniu', full: true, dflt: `Cześć! Zapraszam do aplikacji Cavemasta 3000 (nasze mieszkania): ${location.origin}${location.pathname}` });
  if (!mayTouch) { toast('Tego użytkownika może zmieniać tylko właściciel.'); return; }
  openForm({
    title: isNew ? 'Nowy użytkownik' : u.name, values: u, fields,
    submitText: isNew ? 'Dodaj' : 'Zapisz',
    onSubmit: async (v) => {
      v.email = v.email.toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v.email)) { toast('Wpisz poprawny e-mail.'); return false; }
      if (live(D().users || []).some((x) => x.email === v.email && x.id !== u.id)) { toast('Ten e-mail jest już na liście (sprawdź też nieaktywnych).'); return false; }
      const rec = { ...u, name: v.name, email: v.email, partnerId: v.partnerId, role: editingOwner ? 'owner' : v.role };
      const shareRole = ROLES[rec.role].share;
      if (isNew && v.invite) {
        try { const p = await store.invite(v.email, shareRole, v.message); if (p) rec.permissionId = p.id; rec.invitedAt = new Date().toISOString(); toast('Zaproszenie wysłane do ' + v.email, 4000); }
        catch (e) { toast('Nie udało się wysłać zaproszenia: ' + e.message, 7000); if (!confirm('Dodać użytkownika mimo to (bez dostępu do OneDrive)?')) return false; }
      } else if (!isNew && rec.role !== u.role && rec.permissionId && ROLES[u.role].share !== shareRole) {
        try { await store.setPermissionRole(rec.permissionId, shareRole); } catch (e) { toast('Rola w aplikacji zmieniona, ale nie udało się zmienić uprawnienia w OneDrive: ' + e.message, 7000); }
      }
      upsert('users', rec);
      if (!isNew && self && rec.email === self.email && rec.role !== self.role) rerender();
    },
    onDelete: isNew || editingOwner ? null : async () => {
      if (u.active === false) { upsert('users', { ...u, active: true }); toast('Przywrócono – pamiętaj o ponownym zaproszeniu w OneDrive, jeśli dostęp był odebrany.', 5000); return; }
      if (u.permissionId || store.mode === 'onedrive') {
        try {
          let pid = u.permissionId;
          if (!pid) { const ps = await store.listPermissions(); pid = ps.find((p) => p.email === u.email)?.id; }
          if (pid) await store.removePermission(pid);
        } catch (e) { toast('Nie udało się odebrać dostępu w OneDrive: ' + e.message + ' – zrób to ręcznie w OneDrive.', 8000); }
      }
      upsert('users', { ...u, active: false, permissionId: null });
      permCache = null;
      toast(`${u.name} – dostęp wyłączony`);
    },
  });
  // relabel the delete button: we deactivate, not delete
  const del = document.querySelector('#modal [data-x=del]');
  if (del) del.textContent = u.active === false ? 'Przywróć' : 'Dezaktywuj i odbierz dostęp';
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
