// Pure calculation logic – no DOM. Used by the UI and by tests (node).

export const KONTO = 'konto';
export const UTILITIES = {
  electricity: { label: 'Prąd', labelEn: 'Electricity', category: 'Prąd', meters: ['electricity'] },
  gas: { label: 'Gaz', labelEn: 'Gas', category: 'Gaz', meters: ['gas'] },
  admin: { label: 'Czynsz administracyjny i woda', labelEn: 'Building administration & water', category: 'Czynsz administracyjny', meters: ['water_cold', 'water_hot'] },
  water: { label: 'Woda', labelEn: 'Water', category: 'Woda', meters: ['water_cold', 'water_hot'] },
  internet: { label: 'Internet / TV', labelEn: 'Internet / TV', category: 'Internet / TV', meters: [] },
  other: { label: 'Inne', labelEn: 'Other', category: 'Inne koszty', meters: [] },
};
export const METER_TYPES = {
  electricity: { label: 'Prąd', labelEn: 'Electricity', unit: 'kWh' },
  gas: { label: 'Gaz', labelEn: 'Gas', unit: 'm³' },
  water_cold: { label: 'Woda zimna', labelEn: 'Cold water', unit: 'm³' },
  water_hot: { label: 'Woda ciepła', labelEn: 'Hot water', unit: 'm³' },
  heat: { label: 'Ciepło / podzielnik', labelEn: 'Heat', unit: 'jedn.' },
};
export const BASES = {
  el_kwh: { label: 'kWh prądu', labelEn: 'kWh electricity', unit: 'kWh' },
  gas_kwh: { label: 'kWh gazu (m³ × współczynnik)', labelEn: 'kWh gas', unit: 'kWh' },
  gas_m3: { label: 'm³ gazu', labelEn: 'm³ gas', unit: 'm³' },
  water_m3: { label: 'm³ wody (zimna + ciepła)', labelEn: 'm³ water (cold + hot)', unit: 'm³' },
  water_cold_m3: { label: 'm³ wody zimnej', labelEn: 'm³ cold water', unit: 'm³' },
  water_hot_m3: { label: 'm³ wody ciepłej', labelEn: 'm³ hot water', unit: 'm³' },
  month: { label: 'za miesiąc', labelEn: 'per month', unit: 'mc' },
  m2_month: { label: 'za m² na miesiąc', labelEn: 'per m² per month', unit: 'm²×mc' },
  person_month: { label: 'za osobę na miesiąc', labelEn: 'per person per month', unit: 'os×mc' },
  fixed: { label: 'kwota stała (jednorazowo)', labelEn: 'fixed amount', unit: '' },
};

export const r2 = (x) => Math.round((Number(x) || 0) * 100 + Number.EPSILON * 100) / 100;
export const live = (arr) => (arr || []).filter((x) => !x.deleted);
export const byId = (arr, id) => (arr || []).find((x) => x.id === id);

// ---------- dates ----------
export const parseD = (s) => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
export const fmtD = (t) => new Date(t).toISOString().slice(0, 10);
export const DAY = 86400000;
export const daysBetween = (a, b) => Math.round((parseD(b) - parseD(a)) / DAY);
export const todayStr = () => { const d = new Date(); return fmtD(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); };
export const monthsBetween = (from, to) => r2((daysBetween(from, to) + 1) / 30.4375);
export const lastDayOfMonth = (y, m) => fmtD(Date.UTC(y, m, 0));

// ---------- transactions ----------
export function catTypeMap(data) {
  const m = {};
  for (const c of live(data.categories)) m[c.name] = c.type;
  return m;
}
export function isPartner(data, id) { return !!live(data.settings.partners).find((p) => p.id === id); }

// derived view of one transaction
export function txv(data, t, types = catTypeMap(data)) {
  const type = types[t.category] || '';
  const amt = Number(t.amount) || 0;
  const result = type === 'Przychód' ? amt : (type === 'Media' || type === 'Koszt') ? -amt : 0;
  const partner = isPartner(data, t.paidBy) ? t.paidBy : '';
  let contribution = 0;
  if (partner) {
    if (t.category === 'Wypłata wspólnika') contribution = -amt;
    else if (type === 'Wspólnik' || type === 'Media' || type === 'Koszt') contribution = amt;
  }
  return { type, year: +t.date.slice(0, 4), month: +t.date.slice(5, 7), result, partner, contribution, account: result + contribution };
}

export function txList(data, aptId) {
  const types = catTypeMap(data);
  return live(data.transactions)
    .filter((t) => !aptId || t.apartmentId === aptId)
    .map((t) => ({ ...t, v: txv(data, t, types) }));
}

// Monthly report for one year (like the old year sheets)
export function yearReport(data, year, aptId) {
  const txs = txList(data, aptId);
  const cats = live(data.categories);
  const partners = live(data.settings.partners);
  const z = () => Array(12).fill(0);
  const rows = {};
  for (const c of cats) rows[c.name] = { months: z(), year: 0, cum: 0 };
  const typeTot = {}; for (const t of ['Przychód', 'Media', 'Koszt']) typeTot[t] = { months: z(), year: 0, cum: 0 };
  const result = { months: z(), year: 0, cum: 0 };
  const partner = {}; for (const p of partners) partner[p.id] = { months: z(), year: 0, cum: 0 };
  const partnerTot = { months: z(), year: 0, cum: 0 };
  const acct = z(); let opening = 0, accountCum = 0;
  for (const t of txs) {
    const v = t.v; const amt = Number(t.amount) || 0;
    if (v.year > year) continue;
    accountCum += v.account;
    if (v.year < year) opening += v.account;
    const add = (o, x) => { o.cum += x; if (v.year === year) { o.year += x; o.months[v.month - 1] += x; } };
    if (rows[t.category]) add(rows[t.category], amt);
    if (typeTot[v.type]) add(typeTot[v.type], amt);
    add(result, v.result);
    if (v.partner && partner[v.partner]) { add(partner[v.partner], v.contribution); add(partnerTot, v.contribution); }
    if (v.year === year) acct[v.month - 1] += v.account;
  }
  const balance = []; let run = opening;
  for (let i = 0; i < 12; i++) { run += acct[i]; balance.push(run); }
  return { rows, typeTot, result, partner, partnerTot, opening, balance, closing: accountCum };
}

// partner settlement as of end of `year`
export function partnerSettlement(data, year, aptId) {
  const apts = live(data.apartments).filter((a) => !aptId || a.id === aptId);
  const partners = live(data.settings.partners);
  const txs = txList(data, aptId).filter((t) => t.v.year <= year);
  const out = { apartments: [], capital: 0, reserve: 0, toSplit: 0, partners: {} };
  for (const p of partners) out.partners[p.id] = { gross: 0, contributions: 0, net: 0 };
  for (const a of apts) {
    const cap = txs.filter((t) => t.apartmentId === a.id).reduce((s, t) => s + t.v.result, 0);
    const reserve = Number(a.reserve) || 0;
    const row = { id: a.id, name: a.name, capital: cap, reserve, toSplit: cap - reserve, gross: {} };
    for (const p of partners) {
      const g = (cap - reserve) * (Number((a.shares || {})[p.id]) || 0);
      row.gross[p.id] = g; out.partners[p.id].gross += g;
    }
    out.capital += cap; out.reserve += reserve; out.toSplit += cap - reserve;
    out.apartments.push(row);
  }
  for (const t of txs) if (t.v.partner && out.partners[t.v.partner]) out.partners[t.v.partner].contributions += t.v.contribution;
  for (const p of partners) out.partners[p.id].net = out.partners[p.id].gross + out.partners[p.id].contributions;
  out.account = txs.reduce((s, t) => s + t.v.account, 0);
  out.check = r2(Object.values(out.partners).reduce((s, p) => s + p.net, 0) + out.reserve - out.account);
  return out;
}

export function yearsSummary(data, aptId) {
  const txs = txList(data, aptId);
  const years = {};
  let acct = 0;
  const ys = [...new Set(txs.map((t) => t.v.year))].sort();
  for (const y of ys) years[y] = { year: y, income: 0, media: 0, costs: 0, result: 0, partners: 0, closing: 0 };
  for (const t of txs.sort((a, b) => a.date.localeCompare(b.date))) {
    const Y = years[t.v.year]; const amt = Number(t.amount) || 0;
    if (t.v.type === 'Przychód') Y.income += amt;
    if (t.v.type === 'Media') Y.media += amt;
    if (t.v.type === 'Koszt') Y.costs += amt;
    Y.result += t.v.result; Y.partners += t.v.contribution;
  }
  for (const y of ys) { acct += years[y].result + years[y].partners; years[y].closing = acct; }
  return ys.map((y) => years[y]);
}

// ---------- leases ----------
export function leaseStatus(l, today = todayStr()) {
  if (!l.start) return '';
  if (l.start > today) return 'Przyszła';
  if (!l.end || l.end >= today) return 'Aktywna';
  return 'Zakończona';
}
export function expectedRent(data, year, month, aptId) {
  const first = `${year}-${String(month).padStart(2, '0')}-01`;
  const last = lastDayOfMonth(year, month);
  return live(data.leases).filter((l) => (!aptId || l.apartmentId === aptId) && l.start && l.start <= last && (!l.end || l.end >= first))
    .reduce((s, l) => s + (Number(l.rent) || 0), 0);
}

// ---------- meters ----------
export function meterReadings(data, meterId) {
  return live(data.readings).filter((r) => r.meterId === meterId && r.value !== '' && r.value != null)
    .sort((a, b) => a.date.localeCompare(b.date) || (a.newMeter ? 1 : 0) - (b.newMeter ? 1 : 0));
}
// split readings into segments; a reading with newMeter=true starts a new segment (meter replacement)
function segments(rs) {
  const segs = []; let cur = [];
  for (const r of rs) {
    if (r.newMeter && cur.length) { segs.push(cur); cur = []; }
    cur.push(r);
  }
  if (cur.length) segs.push(cur);
  return segs;
}
function segValueAt(seg, date) {
  const exact = seg.filter((r) => r.date === date);
  if (exact.length) return { value: Number(exact[exact.length - 1].value), method: 'exact', refs: [exact[exact.length - 1]] };
  let before = null, after = null;
  for (const r of seg) { if (r.date < date) before = r; else if (r.date > date && !after) after = r; }
  if (before && after) {
    const f = daysBetween(before.date, date) / daysBetween(before.date, after.date);
    return { value: Number(before.value) + f * (Number(after.value) - Number(before.value)), method: 'interp', refs: [before, after] };
  }
  if (before) return { value: Number(before.value), method: 'before', refs: [before] };
  if (after) return { value: Number(after.value), method: 'after', refs: [after] };
  return { value: null, method: null, refs: [] };
}
export function valueAt(data, meterId, date) {
  const segs = segments(meterReadings(data, meterId));
  if (!segs.length) return { value: null, method: null, refs: [] };
  let seg = segs[0];
  for (const s of segs) if (s[0].date <= date) seg = s;
  return segValueAt(seg, date);
}
// consumption between two dates, handling meter replacements in between
export function consumptionBetween(data, meterId, from, to) {
  const segs = segments(meterReadings(data, meterId));
  if (!segs.length) return null;
  const idx = (d) => { let k = 0; segs.forEach((s, i) => { if (s[0].date <= d) k = i; }); return k; };
  const i1 = idx(from), i2 = idx(to);
  const v1 = segValueAt(segs[i1], from).value, v2 = segValueAt(segs[i2], to).value;
  if (v1 == null || v2 == null) return null;
  if (i1 === i2) return v2 - v1;
  const finalOf = (i) => { const nxt = segs[i + 1][0]; return nxt.oldMeterFinal != null && nxt.oldMeterFinal !== '' ? Number(nxt.oldMeterFinal) : Number(segs[i][segs[i].length - 1].value); };
  let total = finalOf(i1) - v1;
  for (let i = i1 + 1; i < i2; i++) total += finalOf(i) - Number(segs[i][0].value);
  total += v2 - Number(segs[i2][0].value);
  return total;
}
// history table rows: consumption since previous reading and daily average
export function readingHistory(data, meterId) {
  const rs = meterReadings(data, meterId);
  return rs.map((r, i) => {
    const prev = rs[i - 1];
    if (!prev || r.newMeter) return { ...r, usage: null, perDay: null, days: null };
    const days = daysBetween(prev.date, r.date);
    const usage = Number(r.value) - Number(prev.value);
    return { ...r, usage, days, perDay: days > 0 ? usage / days : null };
  });
}

// ---------- tariffs & invoices ----------
export function tariffFor(data, aptId, utility, date) {
  const ts = live(data.tariffs).filter((t) => t.apartmentId === aptId && t.utility === utility && (!date || t.validFrom <= date))
    .sort((a, b) => b.validFrom.localeCompare(a.validFrom));
  return ts[0] || null;
}
export function basisQty(basis, ctx, gasFactor) {
  const c = ctx.consumption || {};
  switch (basis) {
    case 'el_kwh': return c.electricity || 0;
    case 'gas_m3': return c.gas || 0;
    case 'gas_kwh': return (c.gas || 0) * (Number(gasFactor) || 0);
    case 'water_m3': return (c.water_cold || 0) + (c.water_hot || 0);
    case 'water_cold_m3': return c.water_cold || 0;
    case 'water_hot_m3': return c.water_hot || 0;
    case 'month': return ctx.months || 0;
    case 'm2_month': return (ctx.area || 0) * (ctx.months || 0);
    case 'person_month': return (ctx.persons || 0) * (ctx.months || 0);
    case 'fixed': return 1;
    default: return 0;
  }
}
export function tariffCost(tariff, ctx) {
  const lines = (tariff.lines || []).filter((l) => l.name || l.price).map((l) => {
    const qty = basisQty(l.basis, ctx, tariff.gasFactor);
    return { ...l, qty, net: (Number(l.price) || 0) * qty };
  });
  const net = lines.reduce((s, l) => s + l.net, 0);
  const vatRate = Number(tariff.vat) || 0;
  const gross = r2(net * (1 + vatRate));
  return { lines, net, vatRate, vat: gross - r2(net), gross };
}
export function overlapDays(a1, a2, b1, b2) {
  const s = a1 > b1 ? a1 : b1, e = a2 < b2 ? a2 : b2;
  return s > e ? 0 : daysBetween(s, e) + 1;
}
export function invoiceShare(inv, from, to) {
  if (!inv.periodFrom || !inv.periodTo) return 0;
  const total = daysBetween(inv.periodFrom, inv.periodTo) + 1;
  return total > 0 ? (Number(inv.amount) || 0) * overlapDays(inv.periodFrom, inv.periodTo, from, to) / total : 0;
}
export function invoicesFor(data, aptId, utility, from, to) {
  return live(data.invoices).filter((i) => i.apartmentId === aptId && i.utility === utility && i.periodFrom && i.periodTo
    && overlapDays(i.periodFrom, i.periodTo, from, to) > 0);
}

// ---------- tenant settlement ----------
// s = settlement draft; returns computed breakdown
export function computeSettlement(data, s) {
  const consumption = {};
  for (const [type, m] of Object.entries(s.meters || {})) {
    if (m && m.start !== '' && m.end !== '' && m.start != null && m.end != null) consumption[type] = Number(m.end) - Number(m.start) + (Number(m.adjust) || 0);
  }
  const ctx = { months: Number(s.months) || 0, area: Number(s.area) || 0, persons: Number(s.persons) || 0, consumption };
  const items = [];
  for (const u of s.utilities || []) {
    if (u.method === 'none') continue;
    const meta = UTILITIES[u.key] || { label: u.key, labelEn: u.key };
    let amount = 0, detail = null;
    if (u.method === 'tariff') {
      const t = byId(data.tariffs, u.tariffId);
      if (t) { detail = tariffCost(t, ctx); amount = detail.gross; detail.tariffName = t.name; }
    } else if (u.method === 'invoices') {
      const inv = invoicesFor(data, s.apartmentId, u.key, s.from, s.to);
      detail = { invoices: inv.map((i) => ({ id: i.id, vendor: i.vendor, number: i.number, periodFrom: i.periodFrom, periodTo: i.periodTo, amount: Number(i.amount) || 0, share: r2(invoiceShare(i, s.from, s.to)) })) };
      amount = r2(detail.invoices.reduce((x, i) => x + i.share, 0));
    } else if (u.method === 'manual') amount = r2(u.manualAmount);
    items.push({ key: u.key, label: meta.label, labelEn: meta.labelEn, method: u.method, amount: r2(amount), detail });
  }
  const costs = r2(items.reduce((x, i) => x + i.amount, 0));
  const advances = r2(s.advances);
  const extras = (s.extras || []).filter((e) => e.name || e.amount).map((e) => ({ name: e.name, amount: r2(e.amount) }));
  const extrasSum = r2(extras.reduce((x, e) => x + e.amount, 0));
  const balance = r2(costs - advances);
  const due = r2(balance + extrasSum);
  const deposit = r2(s.deposit);
  return { ctx, items, costs, advances, balance, extras, extrasSum, due, deposit, depositReturn: r2(deposit - due) };
}
// sum of advances (Opłaty od najemcy) in period
export function advancesPaid(data, aptId, from, to) {
  return r2(live(data.transactions).filter((t) => t.apartmentId === aptId && t.category === 'Opłaty od najemcy' && t.date >= from && t.date <= to)
    .reduce((s, t) => s + (Number(t.amount) || 0), 0));
}
// suggested new monthly advance: settled costs per month in last settlement
export function suggestedAdvance(result) {
  return result.ctx.months > 0 ? Math.ceil(result.costs / result.ctx.months / 10) * 10 : null;
}

// ---------- occupancy (rented / vacant / owner-occupied), kept as a dated history ----------
export const OCCUPANCY = {
  rented: { label: 'Wynajmowane', cls: 'ok' },
  vacant: { label: 'Puste', cls: 'warn' },
  owner: { label: 'Zamieszkane przez właściciela / wspólnika', short: 'Mieszka właściciel', cls: '' },
};
export function occupancyHistory(apt) { return (apt.occupancy || []).filter((o) => o && o.from && OCCUPANCY[o.status]).slice().sort((a, b) => a.from.localeCompare(b.from)); }
// status on a date; properties without history count as rented (as before this feature)
export function occupancyAt(apt, date = todayStr()) {
  const h = occupancyHistory(apt).filter((o) => o.from <= date);
  return h[h.length - 1] || { status: 'rented', from: '' };
}

// ---------- alerts ----------
export function alerts(data, aptId, today = todayStr()) {
  const out = [];
  const apts = live(data.apartments).filter((a) => !aptId || a.id === aptId);
  for (const l of live(data.leases).filter((l) => !aptId || l.apartmentId === aptId)) {
    if (leaseStatus(l, today) === 'Aktywna' && l.end) {
      const d = daysBetween(today, l.end);
      if (d <= 60) out.push({ level: d <= 14 ? 'bad' : 'warn', text: `Umowa ${l.tenant} kończy się za ${d} dni (${l.end}).`, link: '#/umowy' });
    }
  }
  for (const i of live(data.invoices).filter((i) => (!aptId || i.apartmentId === aptId) && i.status !== 'paid')) {
    const late = i.dueDate && i.dueDate < today;
    out.push({ level: late ? 'bad' : 'warn', text: `${late ? 'Po terminie' : 'Do zapłaty'}: ${i.vendor} ${i.number || ''} – ${r2(i.amount).toFixed(2)} zł${i.dueDate ? ' (termin ' + i.dueDate + ')' : ''}.`, link: '#/faktury' });
  }
  const ym = today.slice(0, 7);
  for (const a of apts) {
    const occ = occupancyAt(a, today);
    const active = live(data.leases).some((l) => l.apartmentId === a.id && leaseStatus(l, today) === 'Aktywna');
    if (occ.status === 'vacant') out.push({ level: 'info', text: `${a.name}: mieszkanie puste${occ.from ? ' od ' + occ.from : ''} – dodaj umowę, gdy znajdzie się najemca.`, link: '#/umowy' });
    if (occ.status === 'rented' && !active && live(data.leases).some((l) => l.apartmentId === a.id)) out.push({ level: 'warn', text: `${a.name}: status „wynajmowane”, ale brak aktywnej umowy – dodaj umowę albo zmień status.`, link: '#/ustawienia' });
    if (occ.status !== 'rented') continue; // rent and meter checks only while rented
    const meters = live(data.meters).filter((m) => m.apartmentId === a.id);
    if (active && meters.length) {
      const has = live(data.readings).some((r) => meters.some((m) => m.id === r.meterId) && r.date.slice(0, 7) === ym);
      if (!has) out.push({ level: 'info', text: `${a.name}: brak odczytów liczników w tym miesiącu.`, link: '#/liczniki' });
    }
    const y = +today.slice(0, 4), m = +today.slice(5, 7);
    for (let k = 1; k <= 2; k++) { // check last 2 closed months
      let yy = y, mm = m - k; if (mm < 1) { mm += 12; yy -= 1; }
      const exp = expectedRent(data, yy, mm, a.id);
      if (!exp || occupancyAt(a, lastDayOfMonth(yy, mm)).status !== 'rented') continue;
      const got = live(data.transactions).filter((t) => t.apartmentId === a.id && t.category === 'Czynsz najmu' && +t.date.slice(0, 4) === yy && +t.date.slice(5, 7) === mm)
        .reduce((s, t) => s + (Number(t.amount) || 0), 0);
      if (got + 0.5 < exp) out.push({ level: 'bad', text: `${a.name}: czynsz za ${String(mm).padStart(2, '0')}.${yy} – wpłynęło ${got.toFixed(2)} z ${exp.toFixed(2)} zł.`, link: '#/transakcje' });
    }
  }
  return out;
}
