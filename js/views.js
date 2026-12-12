import { ic } from './icons.js';
import * as C from './calc.js';
import { h, money, money0, pct, cls, qty, MONTHS, openForm, toast, download, pickFile } from './ui.js';
import { store, ui, D, apts, partners, aptName, partnerName, payerOptions, aptOptions, defaultApt, categoryOptions, upsert, remove, todayStr, rerender, isOwner } from './ctx.js';
import { shrinkImage, merge } from './store.js';

const live = C.live;
const aptLabel = () => (ui.aptId ? aptName(ui.aptId) : 'wszystkie mieszkania');
// occupancy chip, e.g. "Wynajmowane" / "Puste" / "Mieszka: Anna"
export function occChip(a, date) {
  const o = C.occupancyAt(a, date), def = C.OCCUPANCY[o.status];
  const label = o.status === 'owner' ? `Mieszka: ${partnerName(o.partnerId) || 'właściciel'}` : def.label;
  return `<span class="chip ${def.cls}" title="${h(def.label)}${o.from ? ' od ' + o.from : ''}">${ic(o.status === 'rented' ? 'key-round' : o.status === 'vacant' ? 'circle-alert' : 'home')}${h(label)}</span>`;
}
const attLinks = (atts) => (atts || []).map((a) => `<a href="${h(a.webUrl)}" target="_blank" rel="noopener" title="${h(a.name)}">📎</a>`).join(' ');

async function uploadIf(file, sub, aptId) {
  if (!file) return null;
  if (store.mode !== 'onedrive') { toast('Załączniki zapisują się tylko w trybie OneDrive – plik pominięty.', 4000); return null; }
  toast('Wysyłanie pliku do OneDrive…');
  const f = await shrinkImage(file);
  return store.upload(sub, f, aptId);
}

// =============== PULPIT ===============
export function viewDashboard(root) {
  const d = D(), y = ui.year, aid = ui.aptId || null;
  const rep = C.yearReport(d, y, aid);
  const ps = C.partnerSettlement(d, y, aid);
  const al = C.alerts(d, aid);
  const inc = rep.typeTot['Przychód'].year, res = rep.result.year;
  const exp = Array.from({ length: 12 }, (_, i) => C.expectedRent(d, y, i + 1, aid));
  const czynsz = rep.rows['Czynsz najmu'] || { months: Array(12).fill(0), year: 0 };
  const cats = live(d.categories);
  const row = (label, o, c = '') => `<tr class="${c}"><td>${h(label)}</td>${o.months.map((v) => `<td class="n ${cls(v)}">${money(v)}</td>`).join('')}<td class="n ${cls(o.year)}"><b>${money(o.year)}</b></td><td class="n cum ${cls(o.cum)}">${money(o.cum)}</td></tr>`;
  let body = '';
  for (const [t, nice] of [['Przychód', 'Przychody'], ['Media', 'Media'], ['Koszt', 'Koszty']]) {
    body += `<tr class="sec"><td colspan="15">${nice}</td></tr>`;
    for (const c of cats.filter((c) => c.type === t)) { const o = rep.rows[c.name]; if (o && (Math.abs(o.year) > 0.004 || Math.abs(o.cum) > 0.004)) body += row(c.name, o); }
    body += row(nice + ' razem', rep.typeTot[t], 'tot');
  }
  body += row('WYNIK (przychody − media − koszty)', rep.result, 'tot');
  body += `<tr class="sec"><td colspan="15">Wspólnicy (+ wpłaty i zakupy z własnych pieniędzy, − wypłaty)</td></tr>`;
  for (const p of partners()) body += row(p.name, rep.partner[p.id]);
  body += row('Wspólnicy razem', rep.partnerTot, 'tot');
  body += `<tr class="big"><td>STAN KONTA (koniec miesiąca)</td>${rep.balance.map((v) => `<td class="n">${money(v)}</td>`).join('')}<td class="n">${money(rep.balance[11])}</td><td class="n">${money(rep.closing)}</td></tr>`;
  body += `<tr class="sec"><td colspan="15">Kontrola czynszu (wg umów)</td></tr>`;
  body += `<tr><td>Czynsz wg umów</td>${exp.map((v) => `<td class="n">${money(v)}</td>`).join('')}<td class="n"><b>${money(exp.reduce((a, b) => a + b, 0))}</b></td><td></td></tr>`;
  body += `<tr><td>Wpłynęło − wg umów</td>${exp.map((v, i) => { const df = czynsz.months[i] - v; return `<td class="n" style="${df < -0.5 ? 'background:var(--neg-soft)' : ''}">${money(df)}</td>`; }).join('')}<td class="n">${money(czynsz.year - exp.reduce((a, b) => a + b, 0))}</td><td></td></tr>`;

  const occList = apts().filter((a) => !aid || a.id === aid);
  root.innerHTML = `
  <div class="occbar">${occList.map((a) => `<span class="occ"><b>${h(a.name)}</b>${occChip(a)}</span>`).join('')}</div>
  ${al.length ? `<div class="card"><h2>Do zrobienia</h2><ul class="alerts">${al.map((a) => `<li class="${a.level}"><a href="${a.link}">${h(a.text)}</a></li>`).join('')}</ul></div>` : ''}
  <div class="kpis">
    <div class="kpi"><div class="l">Przychody ${y}</div><div class="v">${money0(inc)} zł</div><div class="s">${h(aptLabel())}</div></div>
    <div class="kpi"><div class="l">Wynik ${y}</div><div class="v ${cls(res)}">${money0(res)} zł</div><div class="s">marża ${pct(inc ? res / inc : null)}</div></div>
    <div class="kpi"><div class="l">Media + koszty ${y}</div><div class="v">${money0(rep.typeTot['Media'].year + rep.typeTot['Koszt'].year)} zł</div><div class="s">media ${money0(rep.typeTot['Media'].year)} · koszty ${money0(rep.typeTot['Koszt'].year)}</div></div>
    <div class="kpi"><div class="l">Stan konta (koniec ${y})</div><div class="v">${money0(rep.closing)} zł</div><div class="s">początek roku ${money0(rep.opening)} zł</div></div>
    ${partners().map((p) => `<div class="kpi"><div class="l">${h(p.name)} – kapitał netto</div><div class="v ${cls(ps.partners[p.id].net)}">${money0(ps.partners[p.id].net)} zł</div><div class="s">do rozliczenia</div></div>`).join('')}
  </div>
  <div class="card"><h2>Rok ${y} miesiąc po miesiącu – ${h(aptLabel())}<span class="sp"></span><a class="btn s" href="#/transakcje">+ Dodaj transakcję</a></h2>
  <div class="tw"><table class="rep"><thead><tr><th>Pozycja</th>${MONTHS.map((m) => `<th class="n">${m}</th>`).join('')}<th class="n">Razem ${y}</th><th class="n">Od początku</th></tr></thead><tbody>${body}</tbody></table></div></div>`;
}

// =============== TRANSAKCJE ===============
const txFilter = { q: '', cat: '', payer: '', month: '', allYears: false };
export function viewTransactions(root) {
  const d = D();
  const types = C.catTypeMap(d);
  let list = C.txList(d, ui.aptId || null)
    .filter((t) => txFilter.allYears || t.v.year === ui.year)
    .filter((t) => !txFilter.cat || t.category === txFilter.cat || t.v.type === txFilter.cat)
    .filter((t) => !txFilter.payer || t.paidBy === txFilter.payer)
    .filter((t) => !txFilter.month || t.v.month === +txFilter.month)
    .filter((t) => !txFilter.q || (t.description + ' ' + t.notes + ' ' + t.category).toLowerCase().includes(txFilter.q.toLowerCase()))
    .sort((a, b) => b.date.localeCompare(a.date) || (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  const sum = (t) => list.filter((x) => x.v.type === t).reduce((s, x) => s + (Number(x.amount) || 0), 0);
  const shown = list.slice(0, 400);
  const catOpts = Object.entries(categoryOptions()).map(([g, arr]) => `<optgroup label="${h(g)}"><option value="${h(g)}">— wszystkie: ${h(g)}</option>${arr.map(([v]) => `<option${txFilter.cat === v ? ' selected' : ''}>${h(v)}</option>`).join('')}</optgroup>`).join('');
  root.innerHTML = `<div class="card">
    <h2>Transakcje ${txFilter.allYears ? '(wszystkie lata)' : ui.year} – ${h(aptLabel())}<span class="sp"></span>
      <button class="btn" id="csv">Eksport CSV</button><button class="btn p" id="add">+ Nowa transakcja</button></h2>
    <div class="bar">
      <input id="q" placeholder="Szukaj w opisie…" value="${h(txFilter.q)}" style="min-width:200px">
      <select id="cat"><option value="">Wszystkie kategorie</option>${catOpts}</select>
      <select id="payer"><option value="">Kto płacił: wszyscy</option>${payerOptions().map(([v, l]) => `<option value="${v}"${txFilter.payer === v ? ' selected' : ''}>${h(l)}</option>`).join('')}</select>
      <select id="month"><option value="">Cały rok</option>${MONTHS.map((m, i) => `<option value="${i + 1}"${+txFilter.month === i + 1 ? ' selected' : ''}>${m}</option>`).join('')}</select>
      <label class="small"><input type="checkbox" id="ally"${txFilter.allYears ? ' checked' : ''}> wszystkie lata</label>
    </div>
    <div class="small muted" style="margin-bottom:8px">${list.length} pozycji · przychody <b>${money(sum('Przychód'))}</b> · media <b>${money(sum('Media'))}</b> · koszty <b>${money(sum('Koszt'))}</b> zł${list.length > shown.length ? ` · pokazano pierwsze ${shown.length}` : ''}</div>
    <div class="tw"><table><thead><tr><th>Data</th>${ui.aptId ? '' : '<th>Mieszkanie</th>'}<th>Kategoria</th><th>Opis</th><th class="n">Kwota</th><th>Kto płacił</th><th></th></tr></thead>
    <tbody>${shown.map((t) => `<tr class="click" data-id="${t.id}"><td>${t.date}</td>${ui.aptId ? '' : `<td>${h(aptName(t.apartmentId))}</td>`}<td><span class="chip">${h(t.category)}</span></td>
      <td>${h(t.description)}${t.notes ? `<div class="small muted">${h(t.notes)}</div>` : ''}</td>
      <td class="n ${t.v.type === 'Przychód' ? 'pos' : ''}">${money(t.amount)}</td><td>${h(partnerName(t.paidBy))}</td><td>${attLinks(t.attachments)}</td></tr>`).join('') || '<tr><td colspan="7" class="muted">Brak transakcji dla wybranych filtrów.</td></tr>'}</tbody></table></div></div>`;
  const re = () => viewTransactions(root);
  root.querySelector('#q').oninput = (e) => { txFilter.q = e.target.value; clearTimeout(root._qt); root._qt = setTimeout(() => { re(); const q = root.querySelector('#q'); q.focus(); q.setSelectionRange(q.value.length, q.value.length); }, 250); };
  root.querySelector('#cat').onchange = (e) => { txFilter.cat = e.target.value; re(); };
  root.querySelector('#payer').onchange = (e) => { txFilter.payer = e.target.value; re(); };
  root.querySelector('#month').onchange = (e) => { txFilter.month = e.target.value; re(); };
  root.querySelector('#ally').onchange = (e) => { txFilter.allYears = e.target.checked; re(); };
  root.querySelector('#add').onclick = () => txForm();
  root.querySelector('#csv').onclick = () => {
    const rows = [['Data', 'Mieszkanie', 'Typ', 'Kategoria', 'Opis', 'Kwota', 'Kto płacił', 'Uwagi']].concat(list.map((t) => [t.date, aptName(t.apartmentId), t.v.type, t.category, t.description, String(t.amount).replace('.', ','), partnerName(t.paidBy), t.notes || '']));
    download('transakcje.csv', '﻿' + rows.map((r) => r.map((c) => `"${String(c ?? '').replace(/"/g, '""')}"`).join(';')).join('\r\n'), 'text/csv');
  };
  root.querySelectorAll('tr[data-id]').forEach((tr) => (tr.onclick = (e) => { if (e.target.tagName !== 'A') txForm(C.byId(D().transactions, tr.dataset.id)); }));
}

export function txForm(t, preset = {}) {
  const isNew = !t;
  t = t || { date: todayStr(), apartmentId: defaultApt(), paidBy: 'konto', ...preset };
  openForm({
    title: isNew ? 'Nowa transakcja' : 'Edycja transakcji',
    values: t,
    fields: [
      { k: 'date', label: 'Data', type: 'date', req: true },
      { k: 'apartmentId', label: 'Mieszkanie', type: 'select', options: aptOptions(), req: true },
      { k: 'category', label: 'Kategoria', type: 'select', options: { '': [['', '— wybierz —']], ...categoryOptions() }, req: true },
      { k: 'amount', label: 'Kwota (zł)', type: 'number', req: true, help: 'Dodatnia. Ujemna tylko dla korekty / zwrotu.' },
      { k: 'description', label: 'Opis', full: true, req: true },
      { k: 'paidBy', label: 'Kto płacił', type: 'select', options: payerOptions(), help: 'Imię wspólnika, jeśli zapłacił prywatnie – kwota zaliczy mu się jako wkład. Przy wpłacie/wypłacie wspólnika: jego imię.' },
      { k: 'notes', label: 'Uwagi' },
      { k: 'file', label: 'Załącznik (paragon, faktura, zdjęcie)', type: 'file', accept: 'image/*,application/pdf', full: true, help: (t.attachments || []).length ? 'Obecne: ' + attLinks(t.attachments) : '' },
    ],
    onSubmit: async (v, files) => {
      if (C.catTypeMap(D())[v.category] === 'Wspólnik' && v.paidBy === 'konto') { toast('Przy wpłacie/wypłacie wspólnika wybierz jego imię w polu „Kto płacił”.', 5000); return false; }
      const att = await uploadIf(files.file, `Załączniki/${v.date.slice(0, 4)}/Transakcje`, v.apartmentId);
      upsert('transactions', { ...t, ...v, attachments: [...(t.attachments || []), ...(att ? [att] : [])] });
      toast('Zapisano');
    },
    onDelete: isNew ? null : () => remove('transactions', t.id),
  });
}

// =============== FAKTURY ===============
const invFilter = { status: 'all' };
const utilOptions = () => Object.entries(C.UTILITIES).map(([k, u]) => [k, u.label]);
export function viewInvoices(root) {
  const d = D();
  const list = live(d.invoices).filter((i) => !ui.aptId || i.apartmentId === ui.aptId)
    .filter((i) => invFilter.status === 'all' ? (i.issueDate || i.periodTo || '').slice(0, 4) === String(ui.year) || i.status !== 'paid' : i.status !== 'paid')
    .sort((a, b) => (b.issueDate || '').localeCompare(a.issueDate || ''));
  const today = todayStr();
  const st = (i) => i.status === 'paid' ? `<span class="chip ok">zapłacona ${h(i.paidDate || '')}</span>` : (i.dueDate && i.dueDate < today ? '<span class="chip bad">po terminie</span>' : '<span class="chip warn">do zapłaty</span>');
  root.innerHTML = `<div class="card"><h2>Faktury i rachunki – ${h(aptLabel())}<span class="sp"></span><button class="btn p" id="add">+ Dodaj fakturę</button></h2>
    <div class="bar"><select id="st"><option value="all">Rok ${ui.year} + niezapłacone</option><option value="open"${invFilter.status === 'open' ? ' selected' : ''}>Tylko niezapłacone</option></select>
    <span class="small muted">Faktury od administracji i dostawców. Po oznaczeniu jako zapłacone tworzą transakcję. Okres rozliczeniowy faktury pozwala rozliczyć ją z najemcą proporcjonalnie do dni.</span></div>
    <div class="tw"><table><thead><tr><th>Wystawiona</th>${ui.aptId ? '' : '<th>Mieszkanie</th>'}<th>Dostawca</th><th>Rodzaj</th><th>Nr</th><th>Okres</th><th class="n">Kwota</th><th>Termin</th><th>Status</th><th></th><th></th></tr></thead>
    <tbody>${list.map((i) => `<tr class="click" data-id="${i.id}"><td>${h(i.issueDate || '')}</td>${ui.aptId ? '' : `<td>${h(aptName(i.apartmentId))}</td>`}<td>${h(i.vendor)}</td><td>${h(C.UTILITIES[i.utility]?.label || '')}${i.rechargeable ? ' <span class="chip" title="Rozliczana z najemcą">najemca</span>' : ''}</td><td>${h(i.number || '')}</td>
      <td class="small">${h(i.periodFrom || '')}${i.periodTo ? ' – ' + h(i.periodTo) : ''}</td><td class="n"><b>${money(i.amount)}</b></td><td>${h(i.dueDate || '')}</td><td>${st(i)}</td><td>${attLinks(i.attachments)}</td>
      <td>${i.status !== 'paid' ? `<button class="btn s p" data-pay="${i.id}">Zapłacona</button>` : ''} <button class="btn s" data-tariff="${i.id}" title="Utwórz cennik na podstawie tej faktury">Cennik</button></td></tr>`).join('') || '<tr><td colspan="11" class="muted">Brak faktur.</td></tr>'}</tbody></table></div></div>`;
  root.querySelector('#add').onclick = () => invoiceForm();
  root.querySelector('#st').onchange = (e) => { invFilter.status = e.target.value; viewInvoices(root); };
  root.querySelectorAll('tr[data-id]').forEach((tr) => (tr.onclick = (e) => { if (e.target.closest('button,a')) return; invoiceForm(C.byId(D().invoices, tr.dataset.id)); }));
  root.querySelectorAll('[data-pay]').forEach((b) => (b.onclick = () => payInvoice(C.byId(D().invoices, b.dataset.pay))));
  root.querySelectorAll('[data-tariff]').forEach((b) => (b.onclick = async () => {
    const i = C.byId(D().invoices, b.dataset.tariff);
    const { tariffForm } = await import('./settle.js');
    tariffForm(null, { apartmentId: i.apartmentId, utility: ['electricity', 'gas', 'admin', 'water'].includes(i.utility) ? i.utility : 'admin', validFrom: i.periodFrom || i.issueDate || todayStr(), name: `${i.vendor} ${i.number || ''}`.trim(), vat: i.utility === 'admin' ? 0 : 0.23 });
  }));
}
export function invoiceForm(i, preset = {}) {
  const isNew = !i;
  i = i || { apartmentId: defaultApt(), issueDate: todayStr(), utility: 'electricity', status: 'unpaid', rechargeable: true, ...preset };
  const vendors = [...new Set([...live(D().providers).map((p) => p.name), ...live(D().invoices).map((x) => x.vendor)])].filter(Boolean);
  openForm({
    title: isNew ? 'Nowa faktura / rachunek' : 'Faktura ' + (i.number || ''),
    values: i,
    extra: `<datalist id="vendors">${vendors.map((v) => `<option value="${h(v)}">`).join('')}</datalist>`,
    fields: [
      { k: 'apartmentId', label: 'Mieszkanie', type: 'select', options: aptOptions(), req: true },
      { k: 'vendor', label: 'Dostawca / wystawca', list: 'vendors', req: true },
      { k: 'utility', label: 'Rodzaj', type: 'select', options: utilOptions() },
      { k: 'number', label: 'Numer faktury' },
      { k: 'issueDate', label: 'Data wystawienia', type: 'date' },
      { k: 'dueDate', label: 'Termin płatności', type: 'date' },
      { k: 'periodFrom', label: 'Okres rozliczeniowy od', type: 'date', help: 'Potrzebne do rozliczenia z najemcą „wg faktur”.' },
      { k: 'periodTo', label: 'Okres rozliczeniowy do', type: 'date' },
      { k: 'amount', label: 'Kwota brutto (zł)', type: 'number', req: true, help: 'Ujemna = nadpłata / korekta na plus.' },
      { k: 'category', label: 'Kategoria kosztu', type: 'select', options: { '': [['', 'automatycznie wg rodzaju']], ...categoryOptions('Media'), ...categoryOptions('Koszt') } },
      { k: 'rechargeable', label: 'Najemca', type: 'checkbox', text: 'Rozliczać z najemcą' },
      { k: 'notes', label: 'Uwagi' },
      { k: 'file', label: 'Plik faktury (PDF / zdjęcie)', type: 'file', accept: 'image/*,application/pdf', full: true, help: (i.attachments || []).length ? 'Obecne: ' + attLinks(i.attachments) : 'Zapisze się w OneDrive: Mieszkania/Faktury/rok/' },
    ],
    onSubmit: async (v, files) => {
      const att = await uploadIf(files.file, `Faktury/${(v.issueDate || todayStr()).slice(0, 4)}`, v.apartmentId);
      const rec = upsert('invoices', { ...i, ...v, attachments: [...(i.attachments || []), ...(att ? [att] : [])] });
      if (rec.transactionId) { // keep linked transaction in sync
        const t = C.byId(D().transactions, rec.transactionId);
        if (t && !t.deleted) upsert('transactions', { ...t, amount: rec.amount, apartmentId: rec.apartmentId, category: invCategory(rec), attachments: rec.attachments });
      }
      toast('Zapisano');
      if (isNew && v.status !== 'paid' && confirm('Czy ta faktura jest już zapłacona?')) setTimeout(() => payInvoice(rec), 0);
    },
    onDelete: isNew ? null : () => { remove('invoices', i.id); if (i.transactionId && confirm('Usunąć też powiązaną transakcję?')) remove('transactions', i.transactionId); },
  });
}
const invCategory = (i) => i.category || C.UTILITIES[i.utility]?.category || 'Inne koszty';
export function payInvoice(i) {
  openForm({
    title: `Zapłata: ${i.vendor} ${i.number || ''} – ${money(i.amount)} zł`,
    values: { paidDate: todayStr(), paidBy: 'konto' },
    fields: [
      { k: 'paidDate', label: 'Data zapłaty', type: 'date', req: true },
      { k: 'paidBy', label: 'Kto zapłacił', type: 'select', options: payerOptions() },
    ],
    submitText: 'Zapisz i dodaj transakcję',
    onSubmit: (v) => {
      const t = upsert('transactions', { date: v.paidDate, apartmentId: i.apartmentId, category: invCategory(i), amount: i.amount, paidBy: v.paidBy,
        description: `${i.vendor} ${i.number || ''}`.trim(), notes: i.periodFrom ? `okres ${i.periodFrom} – ${i.periodTo || ''}` : '', invoiceId: i.id, attachments: i.attachments || [] });
      upsert('invoices', { ...i, status: 'paid', paidDate: v.paidDate, paidBy: v.paidBy, transactionId: t.id });
      toast('Faktura zapłacona, transakcja dodana');
    },
  });
}

// =============== LICZNIKI ===============
export function viewMeters(root) {
  const d = D();
  const list = apts().filter((a) => !ui.aptId || a.id === ui.aptId);
  let html = '';
  for (const a of list) {
    const ms = live(d.meters).filter((m) => m.apartmentId === a.id);
    html += `<div class="card"><h2>${h(a.name)}<span class="sp"></span><button class="btn" data-addm="${a.id}">+ Licznik</button><button class="btn p" data-read="${a.id}" ${ms.length ? '' : 'disabled'}>+ Odczyty</button></h2>`;
    if (!ms.length) html += '<p class="muted">Brak liczników. Dodaj liczniki (prąd, gaz, woda), żeby rozliczać najemców wg zużycia.</p>';
    html += '<div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(330px,1fr))">';
    for (const m of ms) {
      const hist = C.readingHistory(d, m.id);
      const last = hist[hist.length - 1];
      const unit = C.METER_TYPES[m.type]?.unit || '';
      const perDays = hist.filter((x) => x.perDay != null && x.perDay >= 0).map((x) => x.perDay).sort((a, b) => a - b);
      const med = perDays.length ? perDays[Math.floor(perDays.length / 2)] : null;
      html += `<div class="meter">
        <div style="display:flex;gap:8px;align-items:center">${ic(/gas|heat/.test(m.type) ? 'flame' : /water/.test(m.type) ? 'droplets' : 'zap', 'mt ' + m.type)}<b>${h(m.label || C.METER_TYPES[m.type]?.label)}</b><span class="muted small">${h(m.serial || '')}</span><span style="flex:1"></span><button class="btn s" data-editm="${m.id}">Edytuj</button></div>
        <div class="small muted" style="margin:4px 0 6px">Ostatni odczyt: ${last ? `<b>${qty(last.value)} ${unit}</b> (${last.date})` : 'brak'}${med != null ? ` · średnio ${qty(med)} ${unit}/dzień` : ''}</div>
        <div class="tw" style="max-height:260px;overflow:auto"><table><thead><tr><th>Data</th><th class="n">Stan</th><th class="n">Zużycie</th><th class="n">/dzień</th><th></th></tr></thead><tbody>
        ${hist.slice().reverse().map((r) => {
          const odd = r.usage != null && (r.usage < 0 || (med && r.perDay > med * 2.5));
          return `<tr class="click" data-rd="${r.id}"><td class="nw">${r.date}${r.newMeter ? ' <span class="chip warn">nowy licznik</span>' : ''}</td><td class="n">${qty(r.value)}</td><td class="n" style="${odd ? 'background:var(--warn-soft)' : ''}">${r.usage != null ? qty(r.usage) : ''}</td><td class="n">${r.perDay != null ? qty(r.perDay) : ''}</td><td>${attLinks(r.photo ? [r.photo] : [])}</td></tr>`;
        }).join('') || '<tr><td colspan="5" class="muted">Brak odczytów</td></tr>'}</tbody></table></div></div>`;
    }
    html += '</div></div>';
  }
  root.innerHTML = (html || '<div class="card">Dodaj najpierw mieszkanie w Ustawieniach.</div>') +
    '<p class="small muted">Żółte zużycie = nietypowo wysokie (ponad 2,5× mediany) albo ujemne – sprawdź odczyt. Przy wymianie licznika zaznacz „nowy licznik” i wpisz końcowy stan starego.</p>';
  root.querySelectorAll('[data-addm]').forEach((b) => (b.onclick = () => meterForm(null, b.dataset.addm)));
  root.querySelectorAll('[data-editm]').forEach((b) => (b.onclick = () => meterForm(C.byId(D().meters, b.dataset.editm))));
  root.querySelectorAll('[data-read]').forEach((b) => (b.onclick = () => readingsForm(b.dataset.read)));
  root.querySelectorAll('tr[data-rd]').forEach((tr) => (tr.onclick = (e) => { if (e.target.tagName !== 'A') readingForm(C.byId(D().readings, tr.dataset.rd)); }));
}
function meterForm(m, aptId) {
  const isNew = !m;
  m = m || { apartmentId: aptId, type: 'electricity' };
  openForm({
    title: isNew ? 'Nowy licznik' : 'Licznik', values: m,
    fields: [
      { k: 'apartmentId', label: 'Mieszkanie', type: 'select', options: aptOptions() },
      { k: 'type', label: 'Rodzaj', type: 'select', options: Object.entries(C.METER_TYPES).map(([k, t]) => [k, `${t.label} (${t.unit})`]) },
      { k: 'label', label: 'Nazwa', placeholder: 'np. Woda zimna – łazienka' },
      { k: 'serial', label: 'Nr licznika / PPE' },
    ],
    onSubmit: (v) => { upsert('meters', { ...m, ...v, label: v.label || C.METER_TYPES[v.type].label }); },
    onDelete: isNew ? null : () => remove('meters', m.id),
  });
}
function readingsForm(aptId) {
  const ms = live(D().meters).filter((m) => m.apartmentId === aptId);
  const fields = [{ k: 'date', label: 'Data odczytu', type: 'date', req: true, dflt: todayStr() }, { k: 'note', label: 'Uwagi' }];
  for (const m of ms) {
    const last = C.readingHistory(D(), m.id).pop();
    fields.push({ k: 'v_' + m.id, label: `${m.label} (${C.METER_TYPES[m.type]?.unit})`, type: 'number', help: last ? `poprzedni: ${qty(last.value)} (${last.date})` : '' });
    fields.push({ k: 'p_' + m.id, label: 'Zdjęcie licznika', type: 'file', accept: 'image/*', capture: true });
  }
  openForm({
    title: 'Odczyty liczników – ' + aptName(aptId), fields,
    onSubmit: async (v, files) => {
      let n = 0;
      for (const m of ms) {
        if (v['v_' + m.id] === '') continue;
        const last = C.readingHistory(D(), m.id).filter((r) => r.date <= v.date).pop();
        if (last && Number(v['v_' + m.id]) < Number(last.value) && !confirm(`${m.label}: nowy stan jest niższy niż poprzedni (${qty(last.value)}). Zapisać mimo to?`)) return false;
        const photo = await uploadIf(files['p_' + m.id], `Liczniki/${aptName(aptId)}/${v.date.slice(0, 4)}`, aptId);
        upsert('readings', { meterId: m.id, date: v.date, value: v['v_' + m.id], note: v.note, photo });
        n++;
      }
      toast(`Zapisano ${n} odczyt(y)`);
    },
  });
}
function readingForm(r) {
  openForm({
    title: 'Odczyt', values: r,
    fields: [
      { k: 'date', label: 'Data', type: 'date', req: true },
      { k: 'value', label: 'Stan licznika', type: 'number', req: true },
      { k: 'newMeter', label: 'Wymiana', type: 'checkbox', text: 'To pierwszy odczyt nowego licznika (wymiana)' },
      { k: 'oldMeterFinal', label: 'Końcowy stan starego licznika', type: 'number', help: 'Tylko przy wymianie – żeby zużycie liczyło się poprawnie.' },
      { k: 'note', label: 'Uwagi', full: true },
      { k: 'file', label: 'Zdjęcie', type: 'file', accept: 'image/*', capture: true },
    ],
    onSubmit: async (v, files) => {
      const m = C.byId(D().meters, r.meterId);
      const photo = await uploadIf(files.file, `Liczniki/${aptName(m?.apartmentId)}/${v.date.slice(0, 4)}`, m?.apartmentId);
      upsert('readings', { ...r, ...v, photo: photo || r.photo || null });
    },
    onDelete: () => remove('readings', r.id),
  });
}

// =============== UMOWY ===============
export function viewLeases(root) {
  const d = D(), today = todayStr();
  const list = live(d.leases).filter((l) => !ui.aptId || l.apartmentId === ui.aptId).sort((a, b) => (b.start || '').localeCompare(a.start || ''));
  root.innerHTML = `<div class="card"><h2>Umowy najmu – ${h(aptLabel())}<span class="sp"></span><button class="btn p" id="add">+ Nowa umowa</button></h2>
  <div class="tw"><table><thead><tr><th>Status</th>${ui.aptId ? '' : '<th>Mieszkanie</th>'}<th>Najemca</th><th>Okres</th><th class="n">Czynsz</th><th class="n">Zaliczki</th><th class="n">Kaucja</th><th>Kontakt</th><th></th><th></th></tr></thead><tbody>
  ${list.map((l) => {
    const s = C.leaseStatus(l, today); const days = l.end && s === 'Aktywna' ? C.daysBetween(today, l.end) : null;
    return `<tr class="click" data-id="${l.id}"><td><span class="chip ${s === 'Aktywna' ? 'ok' : s === 'Przyszła' ? 'warn' : ''}">${s}</span>${days != null && days <= 60 ? `<div class="small neg">koniec za ${days} dni</div>` : ''}</td>${ui.aptId ? '' : `<td>${h(aptName(l.apartmentId))}</td>`}
    <td><b>${h(l.tenant)}</b>${l.notes ? `<div class="small muted">${h(l.notes)}</div>` : ''}</td><td class="small">${h(l.start || '')} – ${h(l.end || 'nieokreślony')}</td>
    <td class="n">${money(l.rent)}</td><td class="n">${money(l.advance)}</td><td class="n">${money(l.deposit)}</td><td class="small">${h(l.phone || '')}<br>${h(l.email || '')}</td><td>${attLinks(l.attachments)}</td>
    <td><button class="btn s" data-settle="${l.id}">Rozlicz media</button></td></tr>`;
  }).join('') || '<tr><td colspan="10" class="muted">Brak umów.</td></tr>'}</tbody></table></div></div>`;
  root.querySelector('#add').onclick = () => leaseForm();
  root.querySelectorAll('tr[data-id]').forEach((tr) => (tr.onclick = (e) => { if (e.target.closest('button,a')) return; leaseForm(C.byId(D().leases, tr.dataset.id)); }));
  root.querySelectorAll('[data-settle]').forEach((b) => (b.onclick = () => { location.hash = '#/rozliczenie/new?lease=' + b.dataset.settle; }));
}
function leaseForm(l) {
  const isNew = !l;
  l = l || { apartmentId: defaultApt(), start: todayStr(), persons: 1, language: 'pl' };
  openForm({
    title: isNew ? 'Nowa umowa' : 'Umowa – ' + l.tenant, values: l,
    fields: [
      { k: 'apartmentId', label: 'Mieszkanie', type: 'select', options: aptOptions(), req: true },
      { k: 'tenant', label: 'Najemca', req: true },
      { k: 'phone', label: 'Telefon' }, { k: 'email', label: 'E-mail' },
      { k: 'start', label: 'Początek', type: 'date', req: true }, { k: 'end', label: 'Koniec', type: 'date', help: 'Puste = czas nieokreślony' },
      { k: 'rent', label: 'Czynsz miesięczny (zł)', type: 'number' }, { k: 'advance', label: 'Zaliczki na media (zł/mc)', type: 'number' },
      { k: 'deposit', label: 'Kaucja (zł)', type: 'number' }, { k: 'persons', label: 'Liczba osób', type: 'number' },
      { k: 'language', label: 'Język rozliczenia', type: 'select', options: [['pl', 'polski'], ['en', 'polski + angielski']] },
      { k: 'notes', label: 'Uwagi' },
      { k: 'file', label: 'Skan umowy / protokół', type: 'file', accept: 'image/*,application/pdf', full: true, help: (l.attachments || []).length ? 'Obecne: ' + attLinks(l.attachments) : '' },
    ],
    onSubmit: async (v, files) => {
      const att = await uploadIf(files.file, `Umowy/${aptName(v.apartmentId)}`, v.apartmentId);
      upsert('leases', { ...l, ...v, attachments: [...(l.attachments || []), ...(att ? [att] : [])] });
    },
    onDelete: isNew ? null : () => remove('leases', l.id),
  });
}

// =============== WSPÓLNICY / LATA ===============
export function viewPartners(root) {
  const d = D(), y = ui.year, aid = ui.aptId || null;
  const ps = C.partnerSettlement(d, y, aid);
  const ys = C.yearsSummary(d, aid);
  const P = partners();
  const max = Math.max(1, ...ys.map((r) => Math.max(r.income, r.media + r.costs, Math.abs(r.result))));
  const W = Math.max(420, ys.length * 70), H = 200, bw = 16;
  const sx = (i) => 40 + i * ((W - 50) / Math.max(1, ys.length));
  const sy = (v) => 170 - (v / max) * 150;
  const bars = ys.map((r, i) => {
    const x = sx(i);
    return `<rect rx="2" x="${x}" y="${sy(r.income)}" width="${bw}" height="${170 - sy(r.income)}" fill="#2a3a5e"><title>Przychody ${money(r.income)}</title></rect>
      <rect rx="2" x="${x + bw + 2}" y="${sy(r.media + r.costs)}" width="${bw}" height="${170 - sy(r.media + r.costs)}" fill="#d4ad6a"><title>Media + koszty ${money(r.media + r.costs)}</title></rect>
      <rect rx="2" x="${x + 2 * bw + 4}" y="${r.result >= 0 ? sy(r.result) : 170}" width="${bw}" height="${Math.abs(sy(r.result) - 170)}" fill="${r.result >= 0 ? '#4f9a76' : '#b23a30'}"><title>Wynik ${money(r.result)}</title></rect>
      <text x="${x + 26}" y="188" text-anchor="middle">${r.year}</text>`;
  }).join('');
  root.innerHTML = `<div class="card"><h2>Rozliczenie wspólników – stan na koniec ${y} – ${h(aptLabel())}</h2>
    <div class="tw"><table style="max-width:820px"><thead><tr><th>Mieszkanie</th><th class="n">Wynik narastająco</th><th class="n">Rezerwa</th><th class="n">Do podziału</th>${P.map((p) => `<th class="n">${h(p.name)} brutto</th>`).join('')}</tr></thead>
    <tbody>${ps.apartments.map((a) => `<tr><td>${h(a.name)}</td><td class="n">${money(a.capital)}</td><td class="n">${money(a.reserve)}</td><td class="n">${money(a.toSplit)}</td>${P.map((p) => `<td class="n">${money(a.gross[p.id])}</td>`).join('')}</tr>`).join('')}
    <tr class="tot"><td>Razem</td><td class="n">${money(ps.capital)}</td><td class="n">${money(ps.reserve)}</td><td class="n">${money(ps.toSplit)}</td>${P.map((p) => `<td class="n">${money(ps.partners[p.id].gross)}</td>`).join('')}</tr></tbody></table></div>
    <div class="tw" style="margin-top:14px"><table style="max-width:620px"><thead><tr><th>Wspólnik</th><th class="n">Udział brutto</th><th class="n">Wpłaty / wypłaty netto</th><th class="n">NETTO – kapitał pozostały</th></tr></thead>
    <tbody>${P.map((p) => { const x = ps.partners[p.id]; return `<tr><td><b>${h(p.name)}</b></td><td class="n">${money(x.gross)}</td><td class="n ${cls(x.contributions)}">${money(x.contributions)}</td><td class="n ${cls(x.net)}"><b>${money(x.net)}</b></td></tr>`; }).join('')}</tbody></table></div>
    <p class="small muted">Netto dodatnie = wspólnikowi należą się jeszcze pieniądze; ujemne = wypłacił więcej niż jego udział. Kontrola (netto + rezerwa − stan konta): ${ps.check === 0 ? '<span class="chip ok">zgodne</span>' : `<span class="chip bad">${money(ps.check)} – sprawdź udziały w Ustawieniach</span>`}</p></div>
  <div class="card"><h2>Podsumowanie lat</h2>
    <div class="tw"><svg class="chart" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><line x1="36" x2="${W}" y1="170" y2="170" stroke="#d8d1c3"/>${bars}</svg></div>
    <div class="legend"><span><i style="background:#2a3a5e"></i>przychody</span><span><i style="background:#d4ad6a"></i>media + koszty</span><span><i style="background:#4f9a76"></i>wynik</span></div>
    <div class="tw" style="margin-top:10px"><table><thead><tr><th>Rok</th><th class="n">Przychody</th><th class="n">Media</th><th class="n">Koszty</th><th class="n">Wynik</th><th class="n">Marża</th><th class="n">Wpłaty/wypłaty wspólników</th><th class="n">Stan konta na koniec</th></tr></thead>
    <tbody>${ys.map((r) => `<tr><td><b>${r.year}</b></td><td class="n">${money(r.income)}</td><td class="n">${money(r.media)}</td><td class="n">${money(r.costs)}</td><td class="n ${cls(r.result)}"><b>${money(r.result)}</b></td><td class="n">${pct(r.income ? r.result / r.income : null)}</td><td class="n ${cls(r.partners)}">${money(r.partners)}</td><td class="n">${money(r.closing)}</td></tr>`).join('')}</tbody></table></div></div>`;
}

// =============== USTAWIENIA ===============
export function viewSettings(root, app) {
  const d = D();
  const P = partners();
  const cats = live(d.categories);
  const prov = live(d.providers);
  root.innerHTML = `
  <div class="card"><h2>Mieszkania<span class="sp"></span><button class="btn p" id="addApt">+ Mieszkanie</button></h2>
    <div class="tw"><table><thead><tr><th>Nazwa</th><th>Adres</th><th>Status</th><th class="n">m²</th><th class="n">Osoby</th>${P.map((p) => `<th class="n">Udział ${h(p.name)}</th>`).join('')}<th class="n">Rezerwa</th></tr></thead><tbody>
    ${apts().map((a) => `<tr class="click" data-apt="${a.id}"><td><b>${h(a.name)}</b></td><td>${h(a.address || '')}</td><td>${occChip(a)}</td><td class="n">${qty(a.area)}</td><td class="n">${qty(a.persons)}</td>${P.map((p) => `<td class="n">${pct((a.shares || {})[p.id] || 0)}</td>`).join('')}<td class="n">${money(a.reserve)}</td></tr>`).join('') || '<tr><td colspan="10" class="muted">Brak mieszkań</td></tr>'}
    </tbody></table></div></div>
  <div class="grid" style="grid-template-columns:repeat(auto-fit,minmax(340px,1fr))">
  <div class="card"><h2>Wspólnicy<span class="sp"></span><button class="btn" id="addP">+ Wspólnik</button></h2>
    <table><tbody>${P.map((p) => `<tr class="click" data-p="${p.id}"><td>${h(p.name)}</td><td class="small muted">${h(p.email || '')}</td></tr>`).join('')}</tbody></table>
    <p class="small muted">Udziały ustawiasz osobno dla każdego mieszkania.</p></div>
  <div class="card"><h2>Kategorie<span class="sp"></span><button class="btn" id="addC">+ Kategoria</button></h2>
    <div style="max-height:320px;overflow:auto"><table><tbody>${cats.sort((a, b) => a.type.localeCompare(b.type)).map((c) => `<tr class="click" data-c="${c.id}"><td>${h(c.name)}</td><td><span class="chip">${h(c.type)}</span></td></tr>`).join('')}</tbody></table></div></div>
  </div>
  <div class="card"><h2>Dostawcy i konta online<span class="sp"></span><button class="btn" id="addV">+ Dostawca</button></h2>
    <div class="tw"><table><thead><tr><th>Mieszkanie</th><th>Usługa</th><th>Firma</th><th>Strona</th><th>Login / nr klienta</th><th>Uwagi</th></tr></thead><tbody>
    ${prov.map((v) => `<tr class="click" data-v="${v.id}"><td>${h(aptName(v.apartmentId))}</td><td>${h(v.service)}</td><td>${h(v.name)}</td><td>${v.url ? `<a href="${h(v.url)}" target="_blank" rel="noopener">${h(v.url)}</a>` : ''}</td><td>${h(v.login || '')}</td><td>${h(v.notes || '')}</td></tr>`).join('')}</tbody></table></div>
    <p class="small muted">Haseł tu nie zapisujemy – trzymajcie je we wspólnym menedżerze haseł.</p></div>
  <div class="card"><h2>Dane i synchronizacja</h2>
    <p>${store.mode === 'onedrive' ? `Dane w OneDrive: ${store.stores.filter((st) => st.data).map((st) => `<a href="${h(st.folder?.webUrl)}" target="_blank" rel="noopener">${h(st.folder?.name || '')}</a>`).join(', ')} · plik <code>mieszkania-data.json</code> w każdym folderze · codzienna kopia w podfolderze <code>Kopie</code>.` : 'Tryb lokalny – dane są tylko w tej przeglądarce.'}</p>
    ${store.legacy ? '<p class="small muted">Wszystkie mieszkania są w jednym wspólnym pliku. Aby każde mieszkanie miało osobny folder i osobny dostęp – zobacz zakładkę <a href="#/uzytkownicy">Użytkownicy</a>.</p>' : ''}
    <div class="bar">
      <button class="btn" id="exp">Pobierz kopię danych (JSON)</button>
      <button class="btn" id="imp">Wczytaj dane z pliku JSON…</button>
      <button class="btn" id="loc">Zmień źródło danych / wyloguj</button>
    </div></div>`;
  root.querySelector('#addApt').onclick = () => aptForm();
  root.querySelectorAll('[data-apt]').forEach((tr) => (tr.onclick = () => aptForm(C.byId(D().apartments, tr.dataset.apt))));
  root.querySelector('#addP').onclick = () => partnerForm();
  root.querySelectorAll('[data-p]').forEach((tr) => (tr.onclick = () => partnerForm(P.find((p) => p.id === tr.dataset.p))));
  root.querySelector('#addC').onclick = () => catForm();
  root.querySelectorAll('[data-c]').forEach((tr) => (tr.onclick = () => catForm(C.byId(D().categories, tr.dataset.c))));
  root.querySelector('#addV').onclick = () => providerForm();
  root.querySelectorAll('[data-v]').forEach((tr) => (tr.onclick = () => providerForm(C.byId(D().providers, tr.dataset.v))));
  root.querySelector('#exp').onclick = () => download(`mieszkania-data-${todayStr()}.json`, JSON.stringify(D(), null, 1));
  root.querySelector('#imp').onclick = async () => {
    const f = await pickFile('.json,application/json'); if (!f) return;
    const incoming = JSON.parse(await f.text());
    const mode = prompt('Wpisz 1 = dołącz (scal z obecnymi danymi), 2 = zastąp wszystkie dane', '1');
    try {
      if (mode === '2' && confirm('Na pewno zastąpić wszystkie dane?')) store.change((d) => { for (const k of Object.keys(d)) delete d[k]; Object.assign(d, incoming); }, ui.aptId);
      else if (mode === '1') store.change((d) => { const m = merge(d, incoming); Object.assign(d, m); }, ui.aptId);
      else return;
      toast('Wczytano dane');
    } catch (e) { toast(e.message, 5000); }
  };
  root.querySelector('#loc').onclick = () => app.resetLocation();
}
function aptForm(a) {
  const isNew = !a; const P = partners();
  a = a || { shares: Object.fromEntries(P.map((p) => [p.id, 1 / Math.max(1, P.length)])), reserve: 0, persons: 1 };
  const fields = [
    { k: 'name', label: 'Nazwa (krótka)', req: true }, { k: 'address', label: 'Adres' },
    { k: 'area', label: 'Powierzchnia m²', type: 'number' }, { k: 'persons', label: 'Domyślna liczba osób', type: 'number' },
    { k: 'reserve', label: 'Rezerwa (zł)', type: 'number', help: 'Kwota pozostawiana na koncie, nie dzielona między wspólników.' },
    ...P.map((p) => ({ k: 'sh_' + p.id, label: `Udział ${p.name} (%)`, type: 'number' })),
    { k: 'occ_status', label: 'Status', type: 'select', options: Object.entries(C.OCCUPANCY).map(([k, o]) => [k, o.label]) },
    { k: 'occ_from', label: 'Od kiedy', type: 'date', help: 'Zmiana statusu zapisuje się w historii – lata wstecz liczą się wg statusu z tamtego czasu.' },
    { k: 'occ_partner', label: 'Kto mieszka (przy statusie „zamieszkane”)', type: 'select', options: [['', '— właściciel / inna osoba —'], ...P.map((p) => [p.id, p.name])] },
    { k: 'notes', label: 'Uwagi', full: true },
  ];
  const vals = { ...a }; for (const p of P) vals['sh_' + p.id] = Math.round(((a.shares || {})[p.id] || 0) * 10000) / 100;
  const occNow = C.occupancyAt(a);
  Object.assign(vals, { occ_status: occNow.status, occ_from: occNow.from || '', occ_partner: occNow.partnerId || '' });
  const hist = C.occupancyHistory(a);
  const histHtml = hist.length ? `<div class="f full"><label>Historia statusu</label><div class="small">${hist.slice().reverse().map((o) => `${o.from} – ${h(C.OCCUPANCY[o.status].label)}${o.status === 'owner' && o.partnerId ? ' (' + h(partnerName(o.partnerId)) + ')' : ''}`).join('<br>')}</div></div>` : '';
  openForm({
    title: isNew ? 'Nowe mieszkanie' : a.name, values: vals, fields, extra: histHtml,
    onSubmit: (v) => {
      const st = v.occ_status, from = v.occ_from || todayStr(), who = st === 'owner' ? v.occ_partner : '';
      delete v.occ_status; delete v.occ_from; delete v.occ_partner;
      let occupancy = C.occupancyHistory(a);
      if (st !== occNow.status || (who || '') !== (occNow.partnerId || '') || (occNow.from && from !== occNow.from) || (!occNow.from && st !== 'rented')) {
        occupancy = occupancy.filter((o) => o.from !== from); // same day = correction
        occupancy.push({ from, status: st, ...(who ? { partnerId: who } : {}) });
        occupancy.sort((x, y) => x.from.localeCompare(y.from));
      }
      const shares = {}; let s = 0;
      for (const p of P) { shares[p.id] = (Number(v['sh_' + p.id]) || 0) / 100; s += shares[p.id]; delete v['sh_' + p.id]; }
      if (P.length && Math.abs(s - 1) > 0.001) { if (Math.abs(s - 0.9999) < 0.001) { /* 33.33×3 */ for (const p of P) shares[p.id] /= s; } else { toast('Udziały muszą sumować się do 100% (teraz ' + (s * 100).toFixed(2) + '%).', 5000); return false; } }
      if (isNew && store.isMulti) { // each property has its own OneDrive folder
        if (!isOwner()) { toast('Nowe mieszkanie (nowy folder) może dodać tylko właściciel.', 5000); return false; }
        toast('Tworzenie folderu w OneDrive…');
        return store.createProperty({ ...v, shares, occupancy }, D()).then(() => { toast('Mieszkanie dodane – osobny folder w OneDrive'); rerender(); });
      }
      upsert('apartments', { ...a, ...v, shares, occupancy });
      if (isNew && !ui.aptId) rerender();
    },
    onDelete: isNew ? null : () => { if (live(D().transactions).some((t) => t.apartmentId === a.id)) { toast('Mieszkanie ma transakcje – nie można usunąć.'); return; } remove('apartments', a.id); },
  });
}
function partnerForm(p) {
  const isNew = !p;
  openForm({
    title: isNew ? 'Nowy wspólnik' : p.name, values: p || {},
    fields: [{ k: 'name', label: 'Imię', req: true }, { k: 'email', label: 'E-mail (konto Microsoft)' }],
    onSubmit: (v) => { upsert('partners', { ...(p || { id: v.name.toLowerCase().replace(/[^a-z0-9]/g, '') + Math.random().toString(36).slice(2, 5) }), ...v }); },
    onDelete: isNew ? null : () => remove('partners', p.id),
  });
}
function catForm(c) {
  const isNew = !c;
  openForm({
    title: isNew ? 'Nowa kategoria' : c.name, values: c || { type: 'Koszt' },
    fields: [{ k: 'name', label: 'Nazwa', req: true }, { k: 'type', label: 'Typ', type: 'select', options: [['Przychód', 'Przychód'], ['Media', 'Media'], ['Koszt', 'Koszt'], ['Wspólnik', 'Wspólnik']] }],
    onSubmit: (v) => {
      if (!isNew && v.name !== c.name) { // rename everywhere
        const old = c.name;
        for (const t of live(D().transactions).filter((t) => t.category === old)) upsert('transactions', { ...t, category: v.name });
        for (const i of live(D().invoices).filter((i) => i.category === old)) upsert('invoices', { ...i, category: v.name });
      }
      upsert('categories', { ...(c || {}), ...v, _prev: c?.name });
    },
    onDelete: isNew ? null : () => { if (live(D().transactions).some((t) => t.category === c.name)) { toast('Kategoria jest używana – zmień najpierw nazwę lub przenieś transakcje.'); return; } remove('categories', c.id); },
  });
}
function providerForm(v0) {
  const isNew = !v0;
  openForm({
    title: isNew ? 'Nowy dostawca' : v0.name, values: v0 || { apartmentId: defaultApt() },
    fields: [
      { k: 'apartmentId', label: 'Mieszkanie', type: 'select', options: aptOptions() }, { k: 'service', label: 'Usługa', placeholder: 'np. Prąd' },
      { k: 'name', label: 'Firma', req: true }, { k: 'url', label: 'Strona (logowanie)' },
      { k: 'login', label: 'Login / nr klienta', help: 'Bez haseł!' }, { k: 'notes', label: 'Uwagi (nr konta do przelewu, tel.)' },
    ],
    onSubmit: (v) => { upsert('providers', { ...(v0 || {}), ...v }); },
    onDelete: isNew ? null : () => remove('providers', v0.id),
  });
}
