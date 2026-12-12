// Adds pictograms to buttons, section headings and KPI tiles, wherever they are rendered.
import { ic } from './icons.js';
import { translate } from './i18n.js';

// [pattern on the button text, icon, strip this prefix from the text]
const BTN = [
  [/^\+ ?Dodaj użytkownika|^Dodaj jako użytkownika/, 'user-plus'],
  [/^\+/, 'plus', /^\+\s*/],
  [/^✕$/, 'x', /^✕$/],
  [/^↻/, 'refresh-cw', /^↻\s*/],
  [/^←/, 'arrow-left', /^←\s*/],
  [/^Odbierz dostęp|^Dezaktywuj/, 'lock-keyhole'],
  [/^Usuń/, 'trash-2'],
  [/^Przywróć/, 'refresh-cw'],
  [/^Zapisz dokument/, 'cloud-check'],
  [/^Zapisz|^Dodaj$/, 'check'],
  [/^Anuluj/, 'x'],
  [/^Drukuj/, 'printer'],
  [/^Eksport/, 'file-down'],
  [/^Pobierz kopię/, 'download'],
  [/^Wczytaj/, 'upload'],
  [/^Zaloguj kontem/, 'key-round'],
  [/^Zaloguj innym|^Zmień źródło/, 'log-out'],
  [/^Moje dane/, 'cloud-check'],
  [/^Tryb lokalny/, 'hard-drive'],
  [/^Połącz/, 'link'],
  [/^Sprawdź udostępnienia/, 'shield-check'],
  [/^Edytuj/, 'pencil'],
  [/^Zapłacona/, 'circle-check'],
  [/^Zaksięguj/, 'check'],
  [/^Rozlicz/, 'calculator'],
  [/^Cennik/, 'banknote'],
  [/^Zacznij od pustych/, 'plus'],
];
const H2 = [
  [/^Transakcje/, 'arrow-left-right'], [/^Faktury/, 'receipt-text'], [/^(2\. )?Liczniki/, 'gauge'], [/^Rozliczenia mediów/, 'calculator'],
  [/^Cenniki/, 'banknote'], [/^Umowy/, 'file-signature'], [/^(Wspólnicy|Rozliczenie wspólników)/, 'users-round'],
  [/^(Podsumowanie lat|Rok |Wynik)/, 'trending-up'], [/^Do zrobienia/, 'circle-alert'], [/^Dane i synchronizacja/, 'cloud-check'],
  [/^Mieszkania/, 'building-2'], [/^Kategorie/, 'tags'], [/^Dostawcy/, 'landmark'], [/^Użytkownicy/, 'user-cog'], [/^Role/, 'shield-check'],
  [/^Historia zmian/, 'history'], [/^Kto ma dostęp/, 'lock-keyhole'], [/^Witaj/, 'home'], [/^1\. Najemca/, 'user-round'],
  [/^3\. Koszty/, 'zap'], [/^4\. Zaliczki/, 'wallet'],
];
const KPI = [[/^Przychody/, 'trending-up'], [/^Wynik/, 'landmark'], [/^Media/, 'zap'], [/^Stan konta/, 'piggy-bank'], [/kapitał/, 'user-round']];

const find = (list, text) => list.find(([re]) => re.test(text));

function decorate(root) {
  root.querySelectorAll('.btn:not([data-ic]), button[data-x]:not([data-ic])').forEach((b) => {
    if (b.querySelector('.ic')) return;
    const text = b.textContent.trim();
    const m = find(BTN, text) || (b.dataset.x === 'ok' ? [0, 'check'] : b.dataset.x === 'del' ? [0, 'trash-2'] : null);
    if (!m) return;
    const label = m[2] ? text.replace(m[2], '') : text;
    b.innerHTML = ic(m[1]) + (label ? `<span>${label.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]))}</span>` : '');
    if (!label) { b.classList.add('icon-only'); b.title = b.title || 'Usuń'; }
  });
  root.querySelectorAll('.card > h2:not([data-ic])').forEach((h) => {
    h.dataset.ic = '1';
    const m = find(H2, h.textContent.trim()); if (m) h.insertAdjacentHTML('afterbegin', ic(m[1], 'h'));
  });
  root.querySelectorAll('td:not([data-dt])').forEach((td) => {
    td.dataset.dt = '1';
    if (/^\d{4}-\d{2}(-\d{2})?\b/.test(td.textContent.trim())) td.classList.add('dt');
  });
  root.querySelectorAll('.kpi:not([data-ic])').forEach((k) => {
    k.dataset.ic = '1';
    const l = k.querySelector('.l'); const m = l && find(KPI, l.textContent.trim());
    if (m) l.insertAdjacentHTML('afterbegin', ic(m[1]));
  });
}

let queued = false;
export function startDecor(...roots) {
  const run = () => { queued = false; roots.forEach((r) => { decorate(r); translate(r); }); };
  const mo = new MutationObserver(() => { if (!queued) { queued = true; queueMicrotask(run); } });
  roots.forEach((r) => mo.observe(r, { childList: true, subtree: true }));
  run();
}
