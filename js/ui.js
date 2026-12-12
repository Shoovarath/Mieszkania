// Small UI helpers: escaping, formatting, modal forms, toasts.
import { tr } from './i18n.js';
export const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nf = new Intl.NumberFormat('pl-PL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const nf0 = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 0 });
const nfq = new Intl.NumberFormat('pl-PL', { maximumFractionDigits: 3 });
export const money = (x, dash = true) => { const v = Number(x) || 0; if (dash && Math.abs(v) < 0.005) return '–'; return nf.format(v); };
export const money0 = (x) => nf0.format(Math.round(Number(x) || 0));
export const qty = (x) => (x == null || x === '' ? '' : nfq.format(Number(x)));
export const pct = (x) => (x == null || !isFinite(x) ? '–' : (x * 100).toFixed(1).replace('.', ',') + '%');
export const cls = (x) => ((Number(x) || 0) < -0.004 ? 'neg' : '');
export const num = (s) => { if (s === '' || s == null) return ''; const v = Number(String(s).replace(/\s/g, '').replace(',', '.')); return isNaN(v) ? '' : v; };
export const MONTHS = ['Sty', 'Lut', 'Mar', 'Kwi', 'Maj', 'Cze', 'Lip', 'Sie', 'Wrz', 'Paź', 'Lis', 'Gru'];

export function toast(msg, ms = 2800) {
  const d = document.createElement('div'); d.className = 'toast'; d.textContent = tr(String(msg));
  document.body.appendChild(d); setTimeout(() => d.remove(), ms);
}

// options: [[value,label]] or {group:[[v,l]]}
function optionsHtml(options, value) {
  const one = ([v, l]) => `<option value="${h(v)}"${String(v) === String(value ?? '') ? ' selected' : ''}>${h(l)}</option>`;
  if (Array.isArray(options)) return options.map(one).join('');
  return Object.entries(options).map(([g, arr]) => `<optgroup label="${h(g)}">${arr.map(one).join('')}</optgroup>`).join('');
}
export function fieldHtml(f, v) {
  const id = 'f_' + f.k;
  const req = f.req ? ' required' : '';
  let input;
  if (f.type === 'select') input = `<select id="${id}" name="${f.k}"${req}>${optionsHtml(f.options, v)}</select>`;
  else if (f.type === 'textarea') input = `<textarea id="${id}" name="${f.k}" rows="${f.rows || 2}">${h(v)}</textarea>`;
  else if (f.type === 'checkbox') input = `<label style="display:flex;gap:6px;align-items:center;font-weight:400;color:inherit"><input type="checkbox" id="${id}" name="${f.k}"${v ? ' checked' : ''}> ${h(f.text || '')}</label>`;
  else if (f.type === 'file') input = `<input type="file" id="${id}" name="${f.k}" ${f.accept ? `accept="${f.accept}"` : ''} ${f.capture ? 'capture="environment"' : ''}>`;
  else if (f.type === 'html') input = f.html;
  else {
    const t = f.type === 'number' ? 'text' : (f.type || 'text');
    const extra = f.type === 'number' ? ' inputmode="decimal"' : '';
    input = `<input type="${t}" id="${id}" name="${f.k}" value="${h(v ?? '')}"${req}${extra}${f.list ? ` list="${f.list}"` : ''}${f.placeholder ? ` placeholder="${h(f.placeholder)}"` : ''}>`;
  }
  return `<div class="f${f.full ? ' full' : ''}">${f.label ? `<label for="${id}">${h(f.label)}${f.req ? ' *' : ''}</label>` : ''}${input}${f.help ? `<div class="help">${f.help}</div>` : ''}</div>`;
}

/**
 * openForm({title, fields, values, submitText, onSubmit(values, files), onDelete, extra, wide})
 * onSubmit may be async; return false to keep the dialog open.
 */
export function openForm(o) {
  const root = document.getElementById('modal');
  const vals = o.values || {};
  root.innerHTML = `<div class="modal-bg"><div class="modal"${o.wide ? ' style="width:min(980px,100%)"' : ''}>
    <h3>${h(o.title)}</h3>
    <form class="form" novalidate>${o.fields.map((f) => fieldHtml(f, vals[f.k] ?? f.dflt)).join('')}${o.extra || ''}</form>
    <div class="actions">
      ${o.onDelete ? '<button class="btn d left" data-x="del">Usuń</button>' : ''}
      <button class="btn" data-x="cancel">Anuluj</button>
      <button class="btn p" data-x="ok">${h(o.submitText || 'Zapisz')}</button>
    </div></div></div>`;
  const form = root.querySelector('form');
  const close = () => { root.innerHTML = ''; };
  const collect = () => {
    const out = {}, files = {};
    for (const f of o.fields) {
      const el = form.elements[f.k];
      if (!el) continue;
      if (f.type === 'checkbox') out[f.k] = el.checked;
      else if (f.type === 'file') files[f.k] = el.files[0] || null;
      else if (f.type === 'number') out[f.k] = num(el.value);
      else out[f.k] = el.value.trim();
    }
    return { out, files };
  };
  root.querySelector('[data-x=cancel]').onclick = close;
  root.querySelector('.modal-bg').addEventListener('mousedown', (e) => { if (e.target.classList.contains('modal-bg')) close(); });
  const ok = root.querySelector('[data-x=ok]');
  ok.onclick = async () => {
    const { out, files } = collect();
    for (const f of o.fields) {
      if (f.req && (out[f.k] === '' || out[f.k] == null)) { toast('Uzupełnij pole: ' + f.label); form.elements[f.k]?.focus(); return; }
    }
    ok.disabled = true; ok.textContent = 'Zapisywanie…';
    try {
      const r = await o.onSubmit(out, files, form);
      if (r !== false) close();
    } catch (e) { console.error(e); toast('Błąd: ' + e.message, 5000); }
    ok.disabled = false; ok.textContent = o.submitText || 'Zapisz';
  };
  form.addEventListener('submit', (e) => { e.preventDefault(); ok.click(); });
  if (o.onDelete) root.querySelector('[data-x=del]').onclick = async () => { if (confirm('Na pewno usunąć?')) { await o.onDelete(); close(); } };
  if (o.onOpen) o.onOpen(form, root);
  setTimeout(() => { if (!form.contains(document.activeElement)) form.querySelector('input:not([type=checkbox]):not([type=file]),select,textarea')?.focus(); }, 30); // don't steal focus from a field already in use
  return { root, form, close };
}

export function confirmBox(msg) { return confirm(msg); }

export function download(name, text, type = 'application/json') {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function pickFile(accept) {
  return new Promise((res) => {
    const i = document.createElement('input'); i.type = 'file'; if (accept) i.accept = accept;
    i.onchange = () => res(i.files[0] || null); i.click();
  });
}
