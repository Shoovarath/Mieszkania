// Tenant utility settlements + price lists (tariffs)
import * as C from './calc.js';
import { h, money, qty, num, openForm, toast, fieldHtml } from './ui.js';
import { store, ui, D, apts, aptName, aptOptions, defaultApt, upsert, remove, todayStr, partners } from './ctx.js';
import { txForm } from './views.js';

const live = C.live;
const UKEYS = ['electricity', 'gas', 'admin', 'water', 'internet', 'other'];
const METHOD = { none: 'nie rozliczam', tariff: 'wg liczników i cennika', invoices: 'wg faktur (proporcjonalnie do dni)', manual: 'kwota ręczna' };

// =============== list page ===============
export function viewSettlements(root) {
  const d = D();
  const ss = live(d.settlements).filter((s) => !ui.aptId || s.apartmentId === ui.aptId).sort((a, b) => (b.to || '').localeCompare(a.to || ''));
  const ts = live(d.tariffs).filter((t) => !ui.aptId || t.apartmentId === ui.aptId).sort((a, b) => a.utility.localeCompare(b.utility) || b.validFrom.localeCompare(a.validFrom));
  root.innerHTML = `
  <div class="card"><h2>Rozliczenia mediów z najemcami<span class="sp"></span><a class="btn p" href="#/rozliczenie/new">+ Nowe rozliczenie</a></h2>
    <p class="small muted" style="margin-top:0">Rozliczenie pobiera stany liczników z zakładki Liczniki, stawki z Cenników (albo faktury z okresu), odejmuje zaliczki wpłacone przez najemcę i liczy, ile kaucji zwrócić. Gotowy dokument (PL lub PL/EN) można wydrukować/zapisać jako PDF i zapisać w OneDrive.</p>
    <div class="tw"><table><thead><tr><th>Okres</th>${ui.aptId ? '' : '<th>Mieszkanie</th>'}<th>Najemca</th><th class="n">Koszty</th><th class="n">Zaliczki</th><th class="n">Do zapłaty</th><th class="n">Zwrot kaucji</th><th>Status</th><th></th></tr></thead><tbody>
    ${ss.map((s) => { const r = C.computeSettlement(d, s); return `<tr class="click" data-id="${s.id}"><td>${h(s.from)} – ${h(s.to)}</td>${ui.aptId ? '' : `<td>${h(aptName(s.apartmentId))}</td>`}<td>${h(s.tenant || '')}</td>
      <td class="n">${money(r.costs)}</td><td class="n">${money(r.advances)}</td><td class="n"><b>${money(r.due)}</b></td><td class="n">${money(r.depositReturn)}</td>
      <td>${s.status === 'final' ? '<span class="chip ok">zaksięgowane</span>' : '<span class="chip warn">szkic</span>'}</td><td>${(s.files || []).map((f) => `<a href="${h(f.webUrl)}" target="_blank" rel="noopener">📄</a>`).join('')}</td></tr>`; }).join('') || '<tr><td colspan="9" class="muted">Brak rozliczeń.</td></tr>'}
    </tbody></table></div></div>
  <div class="card"><h2>Cenniki (stawki z faktur i z zawiadomienia administracji)<span class="sp"></span><button class="btn" id="addT">+ Cennik</button></h2>
    <p class="small muted" style="margin-top:0">Gdy przyjdzie faktura z nowymi stawkami albo nowe zawiadomienie o opłatach ze spółdzielni – dodaj nowy cennik z datą „obowiązuje od”. Stare zostają do rozliczeń wstecz.</p>
    <div class="tw"><table><thead><tr><th>Rodzaj</th>${ui.aptId ? '' : '<th>Mieszkanie</th>'}<th>Nazwa</th><th>Od</th><th class="n">VAT</th><th>Pozycje</th></tr></thead><tbody>
    ${ts.map((t) => `<tr class="click" data-t="${t.id}"><td><span class="chip">${h(C.UTILITIES[t.utility]?.label)}</span></td>${ui.aptId ? '' : `<td>${h(aptName(t.apartmentId))}</td>`}<td>${h(t.name)}</td><td>${h(t.validFrom)}</td><td class="n">${Math.round((t.vat || 0) * 100)}%</td>
      <td class="small">${(t.lines || []).map((l) => `${h(l.name)}: ${qty(l.price)} zł ${h(C.BASES[l.basis]?.label || '')}`).join('<br>')}</td></tr>`).join('') || '<tr><td colspan="6" class="muted">Brak cenników.</td></tr>'}
    </tbody></table></div></div>`;
  root.querySelectorAll('tr[data-id]').forEach((tr) => (tr.onclick = (e) => { if (e.target.tagName !== 'A') location.hash = '#/rozliczenie/' + tr.dataset.id; }));
  root.querySelectorAll('tr[data-t]').forEach((tr) => (tr.onclick = () => tariffForm(C.byId(D().tariffs, tr.dataset.t))));
  root.querySelector('#addT').onclick = () => tariffForm(null, { apartmentId: defaultApt() });
}

// =============== tariff editor ===============
export function tariffForm(t, preset = {}) {
  const isNew = !t;
  t = t ? JSON.parse(JSON.stringify(t)) : { utility: 'electricity', validFrom: todayStr(), vat: 0.23, lines: [], ...preset };
  if (isNew && !t.lines.length) {
    const prev = C.tariffFor(D(), t.apartmentId, t.utility, null);
    t.lines = prev ? JSON.parse(JSON.stringify(prev.lines)) : [{ name: '', basis: t.utility === 'admin' ? 'm2_month' : 'el_kwh', price: '' }];
    if (prev) { t.vat = prev.vat; t.gasFactor = prev.gasFactor; }
  }
  const baseOpts = Object.entries(C.BASES).map(([k, b]) => [k, b.label]);
  let box = null;
  const readLines = () => box && box.querySelectorAll('[data-l]').forEach((el) => { t.lines[+el.dataset.l][el.dataset.f] = el.value; });
  const renderLines = () => {
    box.innerHTML = `<label>Pozycje cennika (cena netto za jednostkę)</label><table><thead><tr><th>Składnik</th><th>Za co</th><th class="n">Cena</th><th></th></tr></thead><tbody>
    ${t.lines.map((l, i) => `<tr><td><input class="inp" data-l="${i}" data-f="name" value="${h(l.name)}"></td><td><select class="inp" data-l="${i}" data-f="basis">${baseOpts.map(([k, lab]) => `<option value="${k}"${l.basis === k ? ' selected' : ''}>${h(lab)}</option>`).join('')}</select></td>
    <td><input class="inp num" style="width:110px" data-l="${i}" data-f="price" value="${h(l.price)}" inputmode="decimal"></td><td><button type="button" class="btn s d" data-del="${i}">✕</button></td></tr>`).join('')}
    </tbody></table><div><button type="button" class="btn s" data-add="1">+ pozycja</button> <span class="help">Np. energia: kWh prądu; opłata abonamentowa: za miesiąc; eksploatacja: za m² na miesiąc; woda: m³ wody.</span></div>`;
    box.querySelector('[data-add]').onclick = () => { readLines(); t.lines.push({ name: '', basis: 'month', price: '' }); renderLines(); };
    box.querySelectorAll('[data-del]').forEach((b) => (b.onclick = () => { readLines(); t.lines.splice(+b.dataset.del, 1); renderLines(); }));
  };
  const dlg = openForm({
    title: isNew ? 'Nowy cennik' : 'Cennik – ' + t.name, values: { ...t, vat: Math.round((t.vat || 0) * 100) }, wide: true,
    fields: [
      { k: 'apartmentId', label: 'Mieszkanie', type: 'select', options: aptOptions(), req: true },
      { k: 'utility', label: 'Rodzaj', type: 'select', options: Object.entries(C.UTILITIES).map(([k, u]) => [k, u.label]) },
      { k: 'name', label: 'Nazwa', req: true, placeholder: 'np. Energa G11 2026' },
      { k: 'validFrom', label: 'Obowiązuje od', type: 'date', req: true },
      { k: 'vat', label: 'VAT %', type: 'number', help: 'Prąd i gaz zwykle 23%. Spółdzielnia – 0 (kwoty brutto).' },
      { k: 'gasFactor', label: 'Współczynnik konwersji gazu (kWh/m³)', type: 'number', help: 'Z faktury za gaz, np. 10,972.' },
    ],
    extra: '<div id="linesBox" class="f full"></div>',
    onSubmit: (v) => {
      readLines();
      const lines = t.lines.filter((l) => l.name || l.price !== '').map((l) => ({ ...l, price: num(l.price) || 0 }));
      if (!lines.length) { toast('Dodaj co najmniej jedną pozycję.'); return false; }
      upsert('tariffs', { ...t, ...v, vat: (Number(v.vat) || 0) / 100, gasFactor: v.gasFactor === '' ? null : v.gasFactor, lines });
      toast('Cennik zapisany');
    },
    onDelete: isNew ? null : () => remove('tariffs', t.id),
  });
  box = dlg.root.querySelector('#linesBox');
  renderLines();
}

// =============== settlement editor ===============
function newDraft(leaseId) {
  const d = D();
  const lease = leaseId ? C.byId(d.leases, leaseId) : live(d.leases).find((l) => (!ui.aptId || l.apartmentId === ui.aptId) && C.leaseStatus(l) !== 'Przyszła');
  const aptId = lease?.apartmentId || defaultApt();
  const apt = C.byId(d.apartments, aptId) || {};
  const prev = live(d.settlements).filter((s) => s.leaseId && s.leaseId === lease?.id).sort((a, b) => b.to.localeCompare(a.to))[0];
  const from = prev ? C.fmtD(C.parseD(prev.to) + C.DAY) : (lease?.start || todayStr());
  const to = lease?.end && lease.end < todayStr() ? lease.end : todayStr();
  const s = { id: '', apartmentId: aptId, leaseId: lease?.id || '', tenant: lease?.tenant || '', language: lease?.language || 'pl', from, to,
    months: C.monthsBetween(from, to), area: apt.area || '', persons: lease?.persons || apt.persons || 1,
    deposit: prev ? '' : (lease?.deposit ?? ''), advances: '', extras: [], meters: {}, utilities: [], status: 'draft', notes: '' };
  fillAuto(s, true);
  return s;
}
// (re)fill meter values, utilities, advances from data
function fillAuto(s, all) {
  const d = D();
  const ms = live(d.meters).filter((m) => m.apartmentId === s.apartmentId);
  const meters = {};
  for (const m of ms) {
    const a = C.valueAt(d, m.id, s.from), b = C.valueAt(d, m.id, s.to);
    const cons = C.consumptionBetween(d, m.id, s.from, s.to);
    const start = a.value == null ? '' : +a.value.toFixed(3);
    const end = b.value == null ? '' : +b.value.toFixed(3);
    const adjust = cons != null && start !== '' && end !== '' ? +(cons - (end - start)).toFixed(3) : 0; // meter replacement correction
    meters[m.type] = { meterId: m.id, start, end, adjust, startInfo: a.method, endInfo: b.method };
  }
  s.meters = meters;
  if (all || !s.utilities.length) {
    s.utilities = UKEYS.map((k) => {
      const t = C.tariffFor(d, s.apartmentId, k, s.to);
      const inv = C.invoicesFor(d, s.apartmentId, k, s.from, s.to);
      const needMeters = (C.UTILITIES[k].meters || []).some((mt) => meters[mt]);
      let method = 'none';
      if (t && (needMeters || k === 'admin')) method = 'tariff'; else if (inv.length) method = 'invoices';
      return { key: k, method, tariffId: t?.id || '', manualAmount: '' };
    });
  }
  s.advances = C.advancesPaid(d, s.apartmentId, s.from, s.to);
}

const infoChip = (m) => ({ exact: '<span class="chip ok" title="odczyt z tego dnia">odczyt</span>', interp: '<span class="chip warn" title="oszacowane liniowo między dwoma odczytami">szacunek</span>', before: '<span class="chip warn" title="ostatni wcześniejszy odczyt">wcześniejszy</span>', after: '<span class="chip warn" title="najbliższy późniejszy odczyt">późniejszy</span>' }[m] || '<span class="chip bad">brak</span>');

export function viewSettlementEditor(root, id, params) {
  const d = D();
  let s;
  if (id === 'new') s = newDraft(params.get('lease'));
  else { const x = C.byId(d.settlements, id); if (!x) { root.innerHTML = '<div class="card">Nie znaleziono rozliczenia.</div>'; return; } s = JSON.parse(JSON.stringify(x)); }
  const leases = live(d.leases).sort((a, b) => (b.start || '').localeCompare(a.start || ''));
  const draw = () => {
    const r = C.computeSettlement(D(), s);
    const ms = Object.entries(s.meters);
    const tariffs = (k) => live(D().tariffs).filter((t) => t.apartmentId === s.apartmentId && t.utility === k).sort((a, b) => b.validFrom.localeCompare(a.validFrom));
    root.innerHTML = `
    <div class="bar"><a class="btn" href="#/rozliczenia">← Rozliczenia</a><b style="font-size:16px;color:var(--navy)">${id === 'new' ? 'Nowe rozliczenie' : 'Rozliczenie'} ${s.status === 'final' ? '<span class="chip ok">zaksięgowane</span>' : ''}</b></div>
    <div class="two">
    <div>
      <div class="card"><h2>1. Najemca i okres</h2><div class="form">
        ${fieldHtml({ k: 'leaseId', label: 'Umowa', type: 'select', options: [['', '— bez umowy —'], ...leases.map((l) => [l.id, `${l.tenant} · ${aptName(l.apartmentId)} · ${l.start}–${l.end || '…'}`])] }, s.leaseId)}
        ${fieldHtml({ k: 'apartmentId', label: 'Mieszkanie', type: 'select', options: aptOptions() }, s.apartmentId)}
        ${fieldHtml({ k: 'tenant', label: 'Najemca (na dokumencie)' }, s.tenant)}
        ${fieldHtml({ k: 'language', label: 'Język dokumentu', type: 'select', options: [['pl', 'polski'], ['en', 'polski + angielski']] }, s.language)}
        ${fieldHtml({ k: 'from', label: 'Okres od', type: 'date' }, s.from)}
        ${fieldHtml({ k: 'to', label: 'Okres do', type: 'date' }, s.to)}
        ${fieldHtml({ k: 'months', label: 'Liczba miesięcy', type: 'number', help: `wyliczone: ${qty(C.monthsBetween(s.from, s.to))} – możesz zaokrąglić` }, s.months)}
        ${fieldHtml({ k: 'area', label: 'Powierzchnia m²', type: 'number' }, s.area)}
        ${fieldHtml({ k: 'persons', label: 'Liczba osób', type: 'number' }, s.persons)}
        <div class="f"><label>&nbsp;</label><button type="button" class="btn" id="refill" title="Pobierz ponownie odczyty, zaliczki i cenniki dla tego okresu">↻ Pobierz dane dla okresu</button></div>
      </div></div>
      <div class="card"><h2>2. Liczniki</h2>
        ${ms.length ? `<div class="tw"><table><thead><tr><th>Licznik</th><th class="n">Stan na początek</th><th class="n">Stan na koniec</th><th class="n">Zużycie</th></tr></thead><tbody>
        ${ms.map(([type, m]) => `<tr><td>${h(C.METER_TYPES[type]?.label || type)} <span class="muted small">${h(C.METER_TYPES[type]?.unit || '')}</span></td>
          <td class="n"><input class="inp num" style="width:110px" data-m="${type}" data-f="start" value="${h(m.start)}" inputmode="decimal"> ${infoChip(m.startInfo)}</td>
          <td class="n"><input class="inp num" style="width:110px" data-m="${type}" data-f="end" value="${h(m.end)}" inputmode="decimal"> ${infoChip(m.endInfo)}</td>
          <td class="n"><b>${r.ctx.consumption[type] != null ? qty(r.ctx.consumption[type]) : '–'}</b>${m.adjust ? `<div class="small muted">w tym korekta wymiany ${qty(m.adjust)}</div>` : ''}</td></tr>`).join('')}
        </tbody></table></div><p class="small muted">Stany pobrane z zakładki Liczniki na daty okresu. „Szacunek” = brak odczytu z tego dnia, wartość wyliczona między odczytami – najlepiej zrobić odczyt w dniu wyprowadzki. Możesz wpisać stan ręcznie.</p>` : '<p class="muted">To mieszkanie nie ma liczników – dodaj je w zakładce Liczniki albo rozlicz wg faktur / kwot ręcznych.</p>'}
      </div>
      <div class="card"><h2>3. Koszty do rozliczenia</h2>
        <div class="tw"><table><thead><tr><th>Media</th><th>Sposób</th><th>Cennik / kwota</th><th class="n">Kwota</th></tr></thead><tbody>
        ${s.utilities.map((u, i) => { const it = r.items.find((x) => x.key === u.key); const ts = tariffs(u.key);
          return `<tr><td>${h(C.UTILITIES[u.key].label)}</td>
          <td><select class="inp" data-u="${i}" data-f="method">${Object.entries(METHOD).map(([k, l]) => `<option value="${k}"${u.method === k ? ' selected' : ''}>${l}</option>`).join('')}</select></td>
          <td>${u.method === 'tariff' ? (ts.length ? `<select class="inp" data-u="${i}" data-f="tariffId">${ts.map((t) => `<option value="${t.id}"${u.tariffId === t.id ? ' selected' : ''}>${h(t.name)} (od ${t.validFrom})</option>`).join('')}</select>` : '<span class="neg small">brak cennika – dodaj w Rozliczeniach → Cenniki</span>')
            : u.method === 'manual' ? `<input class="inp num" style="width:120px" data-u="${i}" data-f="manualAmount" value="${h(u.manualAmount)}" inputmode="decimal">`
            : u.method === 'invoices' ? `<span class="small">${(it?.detail?.invoices || []).map((x) => `${h(x.vendor)} ${h(x.number || '')}: ${money(x.share)} z ${money(x.amount)}`).join('<br>') || '<span class="neg">brak faktur z okresem w tym czasie</span>'}</span>` : ''}</td>
          <td class="n"><b>${it ? money(it.amount) : ''}</b></td></tr>`; }).join('')}
        </tbody></table></div>
        ${r.items.filter((i) => i.method === 'tariff' && i.detail).map((i) => `<details style="margin-top:8px"><summary class="small">Szczegóły: ${h(i.label)} – ${h(i.detail.tariffName)}</summary><table class="small"><tbody>
          ${i.detail.lines.map((l) => `<tr><td>${h(l.name)}</td><td class="n">${qty(l.qty)} ${h(C.BASES[l.basis]?.unit || '')}</td><td class="n">× ${qty(l.price)}</td><td class="n">${money(l.net)}</td></tr>`).join('')}
          <tr class="tot"><td colspan="3">Netto ${i.detail.vatRate ? `+ VAT ${Math.round(i.detail.vatRate * 100)}%` : ''}</td><td class="n">${money(i.detail.net)} → ${money(i.detail.gross)}</td></tr></tbody></table></details>`).join('')}
      </div>
      <div class="card"><h2>4. Zaliczki, potrącenia, kaucja</h2><div class="form">
        ${fieldHtml({ k: 'advances', label: 'Zaliczki wpłacone przez najemcę w okresie', type: 'number', help: 'Suma transakcji „Opłaty od najemcy” z tego okresu – możesz poprawić.' }, s.advances)}
        ${fieldHtml({ k: 'deposit', label: 'Kaucja do rozliczenia', type: 'number', help: 'Puste przy rozliczeniu okresowym (bez wyprowadzki).' }, s.deposit)}
        <div class="f full"><label>Inne pozycje (szkody, braki, sprzątanie; ujemna = na korzyść najemcy)</label>
        <table><tbody>${s.extras.map((e, i) => `<tr><td><input class="inp" data-e="${i}" data-f="name" value="${h(e.name)}" placeholder="opis"></td><td style="width:140px"><input class="inp num" data-e="${i}" data-f="amount" value="${h(e.amount)}" inputmode="decimal" placeholder="kwota"></td><td style="width:40px"><button type="button" class="btn s d" data-edel="${i}">✕</button></td></tr>`).join('')}</tbody></table>
        <div><button type="button" class="btn s" id="addE">+ pozycja</button></div></div>
        ${fieldHtml({ k: 'notes', label: 'Uwagi na dokumencie', type: 'textarea', full: true }, s.notes)}
      </div></div>
    </div>
    <div class="sticky"><div class="card"><h2>Wynik</h2>
      <table class="result"><tbody>
        ${r.items.map((i) => `<tr><td>${h(i.label)}</td><td class="n">${money(i.amount, false)}</td></tr>`).join('')}
        <tr class="tot"><td>Koszty razem</td><td class="n">${money(r.costs, false)}</td></tr>
        <tr><td>− zaliczki wpłacone</td><td class="n">${money(-r.advances, false)}</td></tr>
        <tr class="tot"><td>${r.balance >= 0 ? 'Niedopłata za media' : 'Nadpłata za media'}</td><td class="n ${r.balance < 0 ? 'pos' : ''}">${money(r.balance, false)}</td></tr>
        ${r.extras.map((e) => `<tr><td>${h(e.name)}</td><td class="n">${money(e.amount, false)}</td></tr>`).join('')}
        <tr class="total"><td>${r.due >= 0 ? 'Najemca dopłaca' : 'Zwracamy najemcy'}</td><td class="n">${money(Math.abs(r.due), false)} zł</td></tr>
        ${s.deposit !== '' && s.deposit != null ? `<tr><td>Kaucja</td><td class="n">${money(r.deposit, false)}</td></tr>
        <tr class="total"><td>${r.depositReturn >= 0 ? 'Kaucja do zwrotu' : 'Najemca dopłaca ponad kaucję'}</td><td class="n" style="color:var(--navy)">${money(Math.abs(r.depositReturn), false)} zł</td></tr>` : ''}
      </tbody></table>
      ${C.suggestedAdvance(r) ? `<p class="small muted">Rzeczywiste koszty mediów: ${money(r.costs / (r.ctx.months || 1))} zł/mc. Sugerowana zaliczka na kolejny okres: <b>${money(C.suggestedAdvance(r))} zł</b>.</p>` : ''}
      <div class="actions" style="justify-content:flex-start">
        <button class="btn p" id="save">Zapisz</button>
        <button class="btn" id="printBtn">Drukuj / PDF</button>
        <button class="btn" id="toOd" ${store.mode === 'onedrive' ? '' : 'disabled title="tylko z OneDrive"'}>Zapisz dokument w OneDrive</button>
        <button class="btn" id="book" ${s.status === 'final' ? 'disabled' : ''}>Zaksięguj</button>
        ${s.id ? '<button class="btn d" id="del">Usuń</button>' : ''}
      </div>
      <p class="small muted">„Zaksięguj” dodaje transakcję zwrotu kaucji / dopłaty najemcy i oznacza rozliczenie jako zamknięte.</p>
      ${(s.files || []).length ? `<p class="small">Dokumenty: ${s.files.map((f) => `<a href="${h(f.webUrl)}" target="_blank" rel="noopener">${h(f.name)}</a>`).join(', ')}</p>` : ''}
    </div></div></div>`;
    bind();
  };
  const bind = () => {
    const recompute = () => { const y = window.scrollY; draw(); window.scrollTo(0, y); };
    root.querySelectorAll('.form [name]').forEach((el) => {
      el.onchange = () => {
        const k = el.name; let v = el.value;
        if (['months', 'area', 'persons', 'advances', 'deposit'].includes(k)) v = num(v);
        s[k] = v;
        if (k === 'leaseId' && v) { const l = C.byId(D().leases, v); Object.assign(s, { apartmentId: l.apartmentId, tenant: l.tenant, language: l.language || 'pl', deposit: l.deposit ?? '', persons: l.persons || s.persons, from: l.start, to: l.end && l.end < todayStr() ? l.end : todayStr() }); s.months = C.monthsBetween(s.from, s.to); fillAuto(s, true); }
        if (k === 'apartmentId') { s.area = C.byId(D().apartments, v)?.area || s.area; fillAuto(s, true); }
        if (k === 'from' || k === 'to') { s.months = C.monthsBetween(s.from, s.to); fillAuto(s, false); }
        recompute();
      };
    });
    root.querySelectorAll('[data-m]').forEach((el) => (el.onchange = () => { s.meters[el.dataset.m][el.dataset.f] = num(el.value); s.meters[el.dataset.m][el.dataset.f + 'Info'] = 'exact'; recompute(); }));
    root.querySelectorAll('[data-u]').forEach((el) => (el.onchange = () => { const u = s.utilities[+el.dataset.u]; u[el.dataset.f] = el.dataset.f === 'manualAmount' ? num(el.value) : el.value; if (el.dataset.f === 'method' && el.value === 'tariff' && !u.tariffId) u.tariffId = C.tariffFor(D(), s.apartmentId, u.key, s.to)?.id || ''; recompute(); }));
    root.querySelectorAll('[data-e]').forEach((el) => (el.onchange = () => { s.extras[+el.dataset.e][el.dataset.f] = el.dataset.f === 'amount' ? num(el.value) : el.value; recompute(); }));
    root.querySelectorAll('[data-edel]').forEach((b) => (b.onclick = () => { s.extras.splice(+b.dataset.edel, 1); recompute(); }));
    root.querySelector('#addE').onclick = () => { s.extras.push({ name: '', amount: '' }); recompute(); };
    root.querySelector('#refill').onclick = () => { fillAuto(s, true); recompute(); toast('Pobrano odczyty, zaliczki i cenniki'); };
    const save = () => { const rec = upsert('settlements', s); s.id = rec.id; if (id === 'new') { history.replaceState(null, '', '#/rozliczenie/' + rec.id); id = rec.id; } return rec; };
    root.querySelector('#save').onclick = () => { save(); toast('Zapisano rozliczenie'); recompute(); };
    root.querySelector("#printBtn").onclick = () => { save(); printSettlement(s); };
    root.querySelector('#toOd').onclick = async () => {
      save();
      const html = settlementDoc(s, true);
      const name = `Rozliczenie ${s.from} - ${s.to} ${s.tenant || ''}.html`.replace(/\s+/g, ' ');
      try {
        const f = await store.upload(`Rozliczenia/${aptName(s.apartmentId)}`, new File([html], name, { type: "text/html" }), s.apartmentId);
        s.files = [...(s.files || []), f]; save(); recompute(); toast('Zapisano w OneDrive: ' + f.name);
      } catch (e) { toast('Błąd: ' + e.message, 5000); }
    };
    root.querySelector('#book').onclick = () => {
      const r = C.computeSettlement(D(), s);
      save();
      const hasDep = s.deposit !== '' && s.deposit != null;
      const amount = hasDep ? -r.depositReturn : r.due; // >0 tenant pays us, <0 we pay tenant
      if (Math.abs(amount) < 0.005) { s.status = 'final'; save(); recompute(); return; }
      const cat = hasDep ? 'Kaucja' : 'Opłaty od najemcy';
      const desc = hasDep ? (amount < 0 ? `Zwrot kaucji – ${s.tenant}` : `Dopłata najemcy ponad kaucję – ${s.tenant}`) : (amount > 0 ? `Dopłata za media – ${s.tenant}` : `Zwrot nadpłaty za media – ${s.tenant}`);
      txForm(null, { date: todayStr(), apartmentId: s.apartmentId, category: cat, amount: Math.round(amount * 100) / 100, description: desc, notes: `rozliczenie ${s.from} – ${s.to}`, settlementId: s.id });
      s.status = 'final'; save();
      toast('Sprawdź i zapisz transakcję. Rozliczenie oznaczone jako zaksięgowane.', 5000);
    };
    const del = root.querySelector('#del');
    if (del) del.onclick = () => { if (confirm('Usunąć rozliczenie?')) { remove('settlements', s.id); location.hash = '#/rozliczenia'; } };
  };
  draw();
}

// =============== document ===============
function settlementDoc(s, standalone) {
  const d = D();
  const r = C.computeSettlement(d, s);
  const en = s.language === 'en';
  const T = (pl, e) => (en ? `${pl}<br><span style="color:#666;font-size:90%">${e}</span>` : pl);
  const apt = C.byId(d.apartments, s.apartmentId) || {};
  const fm = (x) => money(x, false);
  const meterRows = Object.entries(s.meters).filter(([t]) => r.ctx.consumption[t] != null).map(([t, m]) => `<tr><td>${T(C.METER_TYPES[t].label, C.METER_TYPES[t].labelEn)}</td><td class="n">${qty(m.start)}</td><td class="n">${qty(m.end)}</td><td class="n">${qty(r.ctx.consumption[t])} ${C.METER_TYPES[t].unit}</td></tr>`).join('');
  const detail = r.items.map((i) => {
    let rows = `<tr class="sec"><td colspan="4"><b>${T(i.label, i.labelEn)}</b></td></tr>`;
    if (i.method === 'tariff' && i.detail) {
      rows += i.detail.lines.filter((l) => l.qty || l.price).map((l) => `<tr><td>${h(l.name)}</td><td class="n">${qty(l.qty)} ${h(C.BASES[l.basis]?.unit || '')}</td><td class="n">${qty(l.price)}</td><td class="n">${fm(l.net)}</td></tr>`).join('');
      if (i.detail.vatRate) rows += `<tr><td colspan="3">${T('VAT', 'VAT')} ${Math.round(i.detail.vatRate * 100)}%</td><td class="n">${fm(i.detail.gross - i.detail.net)}</td></tr>`;
    } else if (i.method === 'invoices' && i.detail) {
      rows += i.detail.invoices.map((x) => `<tr><td>${h(x.vendor)} ${h(x.number || '')} (${x.periodFrom} – ${x.periodTo})</td><td class="n" colspan="2">${T('część za okres najmu', 'share for the rental period')}</td><td class="n">${fm(x.share)}</td></tr>`).join('');
    }
    rows += `<tr class="tot"><td colspan="3">${T('Razem', 'Total')}</td><td class="n">${fm(i.amount)}</td></tr>`;
    return rows;
  }).join('');
  const hasDep = s.deposit !== '' && s.deposit != null;
  const body = `
  <h1>${T('Rozliczenie mediów', 'Utilities settlement')}</h1>
  <table class="info"><tbody>
    <tr><td>${T('Lokal', 'Apartment')}</td><td><b>${h(apt.name || '')}</b> ${h(apt.address || '')}</td></tr>
    <tr><td>${T('Najemca', 'Tenant')}</td><td><b>${h(s.tenant || '')}</b></td></tr>
    <tr><td>${T('Okres', 'Period')}</td><td>${h(s.from)} – ${h(s.to)} (${qty(s.months)} ${T('mies.', 'months')})</td></tr>
    <tr><td>${T('Powierzchnia', 'Area')}</td><td>${qty(s.area)} m²</td></tr>
  </tbody></table>
  ${meterRows ? `<h3>${T('Odczyty liczników', 'Meter readings')}</h3><table><thead><tr><th></th><th class="n">${T('Początek', 'Start')}</th><th class="n">${T('Koniec', 'End')}</th><th class="n">${T('Zużycie', 'Consumption')}</th></tr></thead><tbody>${meterRows}</tbody></table>` : ''}
  <h3>${T('Koszty', 'Costs')}</h3>
  <table><thead><tr><th>${T('Pozycja', 'Item')}</th><th class="n">${T('Ilość', 'Quantity')}</th><th class="n">${T('Cena', 'Price')}</th><th class="n">${T('Wartość zł', 'Amount PLN')}</th></tr></thead><tbody>${detail}</tbody></table>
  <h3>${T('Podsumowanie', 'Summary')}</h3>
  <table><tbody>
    <tr><td>${T('Koszty mediów razem', 'Total utility costs')}</td><td class="n">${fm(r.costs)}</td></tr>
    <tr><td>${T('Zaliczki wpłacone', 'Advance payments made')}</td><td class="n">${fm(-r.advances)}</td></tr>
    <tr class="tot"><td>${r.balance >= 0 ? T('Niedopłata', 'Amount underpaid') : T('Nadpłata', 'Amount overpaid')}</td><td class="n">${fm(r.balance)}</td></tr>
    ${r.extras.map((e) => `<tr><td>${h(e.name)}</td><td class="n">${fm(e.amount)}</td></tr>`).join('')}
    <tr class="tot"><td>${r.due >= 0 ? T('Do zapłaty przez najemcę', 'Amount due from tenant') : T('Do zwrotu najemcy', 'Amount to be refunded to tenant')}</td><td class="n">${fm(Math.abs(r.due))}</td></tr>
    ${hasDep ? `<tr><td>${T('Kaucja', 'Deposit')}</td><td class="n">${fm(r.deposit)}</td></tr>
    <tr class="tot"><td>${r.depositReturn >= 0 ? T('Kaucja do zwrotu', 'Deposit to be returned') : T('Do dopłaty ponad kaucję', 'Amount due above deposit')}</td><td class="n">${fm(Math.abs(r.depositReturn))} zł</td></tr>` : ''}
  </tbody></table>
  ${s.notes ? `<p>${h(s.notes).replace(/\n/g, '<br>')}</p>` : ''}
  <p style="margin-top:40px;display:flex;justify-content:space-between"><span>…………………………<br>${T('Wynajmujący', 'Landlord')}</span><span>…………………………<br>${T('Najemca', 'Tenant')}</span></p>
  <p style="color:#888;font-size:10px">${T('Wygenerowano', 'Generated')} ${todayStr()}</p>`;
  if (!standalone) return body;
  return `<!DOCTYPE html><html lang="pl"><head><meta charset="utf-8"><title>Rozliczenie ${h(s.from)} – ${h(s.to)}</title><style>
    body{font-family:Arial,sans-serif;font-size:13px;max-width:800px;margin:30px auto;color:#000}table{border-collapse:collapse;width:100%;margin-bottom:10px}
    td,th{padding:4px 6px;border-bottom:1px solid #ddd;text-align:left;vertical-align:top}.n{text-align:right;white-space:nowrap}th{background:#eee}
    .tot td{font-weight:bold;border-top:1px solid #000}.sec td{background:#f3f5f9}.info td:first-child{width:160px;color:#555}h1{font-size:20px}h3{margin:18px 0 6px}</style></head><body>${body}</body></html>`;
}
function printSettlement(s) {
  const p = document.getElementById('print');
  p.innerHTML = `<style>#print table{border-collapse:collapse;width:100%;margin-bottom:10px}#print td,#print th{padding:4px 6px;border-bottom:1px solid #ddd;text-align:left}#print .n{text-align:right}#print .sec td{background:#f3f5f9}#print .info td:first-child{width:160px}</style>` + settlementDoc(s, false);
  setTimeout(() => window.print(), 50);
}
