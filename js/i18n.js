// Interface language (PL / EN).
// The app is written in Polish; in English mode a translation layer replaces the Polish interface texts on screen
// (text, dropdown options, placeholders, tooltips, messages). Data typed by users is not changed.
// To add a translation: add a line to EN below ("Polish text": "English text").

const LS = 'cavemasta.lang';
export const LANG = (() => { try { return localStorage.getItem(LS) === 'en' ? 'en' : 'pl'; } catch { return 'pl'; } })();
export function setLang(l) { localStorage.setItem(LS, l); location.reload(); }
document.documentElement.lang = LANG;

const EN = {
  // ---- navigation, top bar
  'Pulpit': 'Dashboard', 'Transakcje': 'Transactions', 'Faktury': 'Invoices', 'Liczniki': 'Meters', 'Rozliczenia': 'Settlements', 'Umowy': 'Leases',
  'Wspólnicy i lata': 'Partners & years', 'Ustawienia': 'Settings', 'Użytkownicy': 'Users', 'Wszystkie mieszkania': 'All properties', 'wszystkie mieszkania': 'all properties',
  'Tryb lokalny': 'Local mode', 'Zapisywanie…': 'Saving…', 'Zmiany czekają…': 'Changes pending…', 'Błąd zapisu – kliknij, aby ponowić': 'Save failed – click to retry',
  'Offline – zapisze się po połączeniu': 'Offline – will save when connected', 'Łączenie z OneDrive…': 'Connecting to OneDrive…', 'Ładowanie…': 'Loading…',
  'Właściciel': 'Owner', 'Administrator': 'Administrator', 'Edytor': 'Editor', 'Tylko': 'View', 'Tylko podgląd': 'View only', 'Właściciel (główny admin)': 'Owner (top admin)',
  'Sty': 'Jan', 'Lut': 'Feb', 'Mar': 'Mar', 'Kwi': 'Apr', 'Maj': 'May', 'Cze': 'Jun', 'Lip': 'Jul', 'Sie': 'Aug', 'Wrz': 'Sep', 'Paź': 'Oct', 'Lis': 'Nov', 'Gru': 'Dec',

  // ---- start / access screens
  'Wspólna aplikacja do zarządzania mieszkaniami na wynajem. Dane są przechowywane w folderze OneDrive.': 'A shared app for managing rental properties. The data is stored in a OneDrive folder.',
  'Zalogowano jako': 'Signed in as', 'wyloguj': 'sign out', 'Folder udostępniony mi przez innego wspólnika': 'A folder shared with me by another partner',
  'Wklej link do folderu, który dostałeś mailem (lub z OneDrive → Udostępnione).': 'Paste the folder link you received by email (or from OneDrive → Shared).',
  'Połącz': 'Connect', 'Zaloguj kontem Microsoft (OneDrive)': 'Sign in with a Microsoft account (OneDrive)',
  'Tryb lokalny – bez OneDrive (dane tylko w tej przeglądarce)': 'Local mode – without OneDrive (data only in this browser)',
  'Logowanie do OneDrive nie jest jeszcze skonfigurowane (brak': 'OneDrive sign-in is not configured yet (missing', 'w pliku': 'in', 'patrz README).': 'see README).',
  'Wklej pełny link zaczynający się od https://': 'Paste the full link starting with https://',
  'Brak dostępu do folderu. Sprawdź, czy link jest poprawny i czy folder został Ci udostępniony z prawem edycji (na to samo konto Microsoft).': 'No access to the folder. Check that the link is correct and that the folder was shared with you with edit rights (to this Microsoft account).',
  'Nowy folder danych': 'New data folder', 'W folderze': 'The folder', 'nie ma jeszcze pliku': 'does not contain the file',
  'Wczytaj plik mieszkania-data.json z komputera (dane przeniesione ze starego Excela)': 'Load mieszkania-data.json from your computer (data moved from the old Excel)',
  'Zacznij od pustych danych': 'Start with empty data', '← Wróć': '← Back', 'Wróć': 'Back',
  'Jeśli to folder współdzielony – poproś właściciela, aby najpierw otworzył aplikację i założył dane.': 'If this is a shared folder, ask the owner to open the app first and create the data.',
  'Brak dostępu': 'No access', 'Jesteś zalogowany jako': 'You are signed in as',
  'ale tego konta nie ma na liście użytkowników aplikacji albo zostało wyłączone.': 'but this account is not on the app\'s user list or has been deactivated.',
  'Poproś administratora, aby dodał dokładnie ten adres e-mail w zakładce': 'Ask an administrator to add exactly this email address in the tab',
  'Ten folder nie ma jeszcze listy użytkowników. Właściciel folderu musi najpierw otworzyć aplikację u siebie – wtedy zostanie głównym administratorem i będzie mógł Cię dodać.': 'This folder has no user list yet. The folder owner must open the app first – they become the top administrator and can then add you.',
  'Zaloguj innym kontem': 'Sign in with another account', 'Zmień źródło danych': 'Change data source', 'Zmień źródło danych / wyloguj': 'Change data source / sign out',
  'Witaj!': 'Welcome!', 'Zacznij od dodania wspólników i mieszkania w': 'Start by adding partners and a property in', 'Ustawieniach': 'Settings',
  'Odłączyć to urządzenie od obecnego źródła danych? (Dane w OneDrive zostają nietknięte.)': 'Disconnect this device from the current data source? (The data in OneDrive stays untouched.)',
  'Wylogować też z konta Microsoft?': 'Also sign out of the Microsoft account?', 'Błąd połączenia:': 'Connection error:', 'Błąd widoku:': 'View error:', 'Błąd:': 'Error:',
  'Dane zapisane w OneDrive': 'Data saved in OneDrive', 'Ten widok jest dostępny tylko dla administratorów.': 'This view is available to administrators only.',

  // ---- dashboard
  'Do zrobienia': 'To do', 'Przychody': 'Income', 'Wynik': 'Result', 'Media + koszty': 'Utilities + costs', 'Stan konta (koniec': 'Account balance (end of',
  'kapitał netto': 'net capital', 'do rozliczenia': 'to settle', 'marża': 'margin', 'media': 'utilities', 'koszty': 'costs', 'początek roku': 'start of year',
  'miesiąc po miesiącu': 'month by month', 'Rok': 'Year', '+ Dodaj transakcję': '+ Add transaction', 'Dodaj transakcję': 'Add transaction', 'Pozycja': 'Item', 'Razem': 'Total', 'Od początku': 'Since start',
  'Media': 'Utilities', 'Koszty': 'Costs', 'Przychody razem': 'Income total', 'Media razem': 'Utilities total', 'Koszty razem': 'Costs total',
  'WYNIK (przychody − media − koszty)': 'RESULT (income − utilities − costs)', 'Wspólnicy (+ wpłaty i zakupy z własnych pieniędzy, − wypłaty)': 'Partners (+ contributions and purchases with own money, − withdrawals)',
  'Wspólnicy razem': 'Partners total', 'STAN KONTA (koniec miesiąca)': 'ACCOUNT BALANCE (end of month)', 'Kontrola czynszu (wg umów)': 'Rent check (per leases)',
  'Czynsz wg umów': 'Rent per leases', 'Wpłynęło − wg umów': 'Received − per leases',
  'Wynajmowane': 'Rented', 'Puste': 'Vacant', 'Zamieszkane przez właściciela / wspólnika': 'Lived in by the owner / a partner', 'Mieszka właściciel': 'Owner lives here', 'Mieszka:': 'Lives here:', 'właściciel': 'owner',

  // ---- categories and types (display only – stored names stay Polish)
  'Przychód': 'Income', 'Koszt': 'Cost', 'Wspólnik': 'Partner', 'Czynsz najmu': 'Rent', 'Kaucja': 'Deposit', 'Opłaty od najemcy': 'Tenant charges (advances)',
  'Czynsz administracyjny': 'Building admin fee', 'Prąd': 'Electricity', 'Gaz': 'Gas', 'Woda': 'Water', 'Woda zimna': 'Cold water', 'Woda ciepła': 'Hot water', 'Ciepło / podzielnik': 'Heat / allocator',
  'Ubezpieczenie': 'Insurance', 'Inne koszty': 'Other costs', 'Urząd skarbowy': 'Tax office', 'Opłaty bankowe': 'Bank fees', 'Wyposażenie i remont': 'Furnishing & repairs',
  'Środki czystości': 'Cleaning supplies', 'Ogłoszenia': 'Advertising', 'Podatek od nieruchomości': 'Property tax', 'Wpłata wspólnika': 'Partner contribution', 'Wypłata wspólnika': 'Partner withdrawal',
  'Czynsz administracyjny i woda': 'Building admin fee and water', 'Internet': 'Internet',

  // ---- transactions
  'Szukaj w opisie…': 'Search description…', 'Wszystkie kategorie': 'All categories', 'Kto płacił: wszyscy': 'Paid by: everyone', 'Cały rok': 'Whole year', 'wszystkie lata': 'all years', '(wszystkie lata)': '(all years)',
  'Eksport CSV': 'Export CSV', '+ Nowa transakcja': '+ New transaction', 'Nowa transakcja': 'New transaction', 'pozycji · przychody': 'items · income',
  'Data': 'Date', 'Mieszkanie': 'Property', 'Kategoria': 'Category', 'Opis': 'Description', 'Kwota': 'Amount', 'Kto płacił': 'Paid by', 'Konto / karta': 'Account / card',
  'Brak transakcji dla wybranych filtrów': 'No transactions for the selected filters', 'Transakcja': 'Transaction',
  'Kwota (zł)': 'Amount (zł)', 'Dodatnia. Ujemna tylko dla korekty / zwrotu.': 'Positive. Negative only for corrections / refunds.', 'Uwagi': 'Notes',
  'Imię wspólnika, jeśli zapłacił prywatnie – kwota zaliczy mu się jako wkład. Przy wpłacie/wypłacie wspólnika: jego imię.': 'The partner\'s name if they paid privately – the amount counts as their contribution. For a partner contribution/withdrawal: their name.',
  'Załącznik (paragon, faktura, zdjęcie)': 'Attachment (receipt, invoice, photo)', '— wybierz —': '— choose —',
  'Przy wpłacie/wypłacie wspólnika wybierz jego imię w polu „Kto płacił”.': 'For a partner contribution/withdrawal choose their name in “Paid by”.',
  'Załączniki zapisują się tylko w trybie OneDrive – plik pominięty.': 'Attachments are saved only in OneDrive mode – file skipped.', 'Wysyłanie pliku do OneDrive…': 'Uploading file to OneDrive…',
  'Załączniki działają tylko z OneDrive.': 'Attachments work only with OneDrive.', 'Zapisano': 'Saved',

  // ---- invoices
  'Faktury i rachunki': 'Invoices and bills', '+ Dodaj fakturę': '+ Add invoice', 'Tylko niezapłacone': 'Unpaid only', '+ niezapłacone': '+ unpaid',
  'Faktury od administracji i dostawców. Po oznaczeniu jako zapłacone tworzą transakcję. Okres rozliczeniowy faktury pozwala rozliczyć ją z najemcą proporcjonalnie do dni.': 'Invoices from the building administration and suppliers. Marking one as paid creates a transaction. The billing period lets you settle it with the tenant pro rata by days.',
  'Wystawiona': 'Issued', 'Dostawca': 'Supplier', 'Numer': 'Number', 'Okres': 'Period', 'Termin': 'Due', 'Status': 'Status', 'Zapłacona': 'Paid', 'zapłacona': 'paid', 'do zapłaty': 'to pay', 'po terminie': 'overdue', 'Brak faktur': 'No invoices',
  'Nowa faktura / rachunek': 'New invoice / bill', 'Faktura': 'Invoice', 'Data wystawienia': 'Issue date', 'Termin płatności': 'Payment due', 'Kwota brutto (zł)': 'Gross amount (zł)',
  'Rodzaj': 'Type', 'Okres od': 'Period from', 'Okres do': 'Period to', 'Rozliczana z najemcą': 'Recharged to tenant', 'Rozliczać z najemcą': 'Recharge to tenant',
  'Potrzebne do rozliczenia z najemcą „wg faktur”.': 'Needed to settle with the tenant “by invoices”.', 'Plik faktury (PDF / zdjęcie)': 'Invoice file (PDF / photo)',
  'Zapisz i dodaj transakcję': 'Save and add transaction', 'Czy ta faktura jest już zapłacona?': 'Is this invoice already paid?', 'Data zapłaty': 'Payment date', 'Kto zapłacił': 'Paid by',
  'Faktura zapłacona, transakcja dodana': 'Invoice paid, transaction added', 'Usunąć też powiązaną transakcję?': 'Also delete the linked transaction?', 'Cennik': 'Price list', 'Inne': 'Other',
  'Administracja / czynsz': 'Administration / fee', 'Spółdzielnia': 'Housing cooperative',

  // ---- meters
  '+ Licznik': '+ Meter', '+ Odczyty': '+ Readings', 'Edytuj': 'Edit', 'Ostatni odczyt:': 'Last reading:', 'średnio': 'average', 'Stan': 'Reading', 'Zużycie': 'Usage', '/dzień': '/day', 'brak': 'none',
  'Brak odczytów': 'No readings', 'nowy licznik': 'new meter', 'Brak liczników. Dodaj liczniki (prąd, gaz, woda), żeby rozliczać najemców wg zużycia.': 'No meters. Add meters (electricity, gas, water) to settle tenants by usage.',
  'Żółte zużycie = nietypowo wysokie (ponad 2,5× mediany) albo ujemne – sprawdź odczyt. Przy wymianie licznika zaznacz „nowy licznik” i wpisz końcowy stan starego.': 'Yellow usage = unusually high (over 2.5× the median) or negative – check the reading. When a meter is replaced, tick “new meter” and enter the old meter\'s final reading.',
  'Dodaj najpierw mieszkanie w Ustawieniach.': 'Add a property in Settings first.', 'Nowy licznik': 'New meter', 'Licznik': 'Meter', 'Nazwa': 'Name', 'Numer seryjny': 'Serial number',
  'np. Woda zimna – łazienka': 'e.g. Cold water – bathroom', 'Odczyty liczników': 'Meter readings', 'Odczyty liczników –': 'Meter readings –', 'Data odczytu': 'Reading date', 'Stan licznika': 'Meter reading',
  'Zdjęcie licznika': 'Meter photo', 'Zdjęcie': 'Photo', 'Końcowy stan starego licznika': 'Old meter\'s final reading', 'Tylko przy wymianie – żeby zużycie liczyło się poprawnie.': 'Only when replaced – so usage is calculated correctly.',
  'nowy stan jest niższy niż poprzedni': 'the new reading is lower than the previous one', 'Zapisać mimo to?': 'Save anyway?', 'odczyt': 'reading',

  // ---- settlements & price lists
  'Rozliczenia mediów z najemcami': 'Utility settlements with tenants', '+ Nowe rozliczenie': '+ New settlement', 'Najemca': 'Tenant', 'Zaliczki': 'Advances', 'Do zapłaty': 'To pay', 'Zwrot kaucji': 'Deposit refund',
  'Brak rozliczeń': 'No settlements', 'szkic': 'draft', 'zaksięgowane': 'booked',
  'Rozliczenie pobiera stany liczników z zakładki Liczniki, stawki z Cenników (albo faktury z okresu), odejmuje zaliczki wpłacone przez najemcę i liczy, ile kaucji zwrócić. Gotowy dokument (PL lub PL/EN) można wydrukować/zapisać jako PDF i zapisać w OneDrive.': 'A settlement takes meter readings from Meters, rates from Price lists (or invoices for the period), subtracts the advances paid by the tenant and calculates how much deposit to return. The finished document (PL or PL/EN) can be printed / saved as PDF and stored in OneDrive.',
  'Cenniki (stawki z faktur i z zawiadomienia administracji)': 'Price lists (rates from invoices and the administration notice)', '+ Cennik': '+ Price list',
  'Gdy przyjdzie faktura z nowymi stawkami albo nowe zawiadomienie o opłatach ze spółdzielni – dodaj nowy cennik z datą „obowiązuje od”. Stare zostają do rozliczeń wstecz.': 'When an invoice with new rates or a new fee notice from the cooperative arrives, add a new price list with a “valid from” date. Old ones stay for settling past periods.',
  'Od': 'From', 'Pozycje': 'Items', 'Brak cenników': 'No price lists', 'Nowy cennik': 'New price list', 'Cennik –': 'Price list –', 'Obowiązuje od': 'Valid from',
  'Współczynnik konwersji gazu (kWh/m³)': 'Gas conversion factor (kWh/m³)', 'Prąd i gaz zwykle 23%. Spółdzielnia – 0 (kwoty brutto).': 'Electricity and gas usually 23%. Cooperative – 0 (gross amounts).',
  'Pozycje cennika (cena netto za jednostkę)': 'Price list items (net price per unit)', 'Składnik': 'Component', 'Za co': 'Per', 'Cena': 'Price', '+ pozycja': '+ item',
  'Np. energia: kWh prądu; opłata abonamentowa: za miesiąc; eksploatacja: za m² na miesiąc; woda: m³ wody.': 'E.g. energy: kWh of electricity; subscription fee: per month; maintenance: per m² per month; water: m³ of water.',
  'Dodaj co najmniej jedną pozycję.': 'Add at least one item.', 'Cennik zapisany': 'Price list saved',
  'kWh prądu': 'kWh of electricity', 'kWh gazu (m³ × współczynnik)': 'kWh of gas (m³ × factor)', 'm³ gazu': 'm³ of gas', 'm³ wody (zimna + ciepła)': 'm³ of water (cold + hot)', 'm³ wody zimnej': 'm³ of cold water',
  'm³ wody ciepłej': 'm³ of hot water', 'za miesiąc': 'per month', 'za m² na miesiąc': 'per m² per month', 'za osobę na miesiąc': 'per person per month', 'kwota stała (jednorazowo)': 'fixed amount (one-off)',
  'Rozliczenie mediów': 'Utility settlement', '← Rozliczenia': '← Settlements', 'Nie znaleziono rozliczenia': 'Settlement not found',
  '1. Najemca i okres': '1. Tenant and period', 'Umowa': 'Lease', 'Najemca (na dokumencie)': 'Tenant (on the document)', 'Język dokumentu': 'Document language', 'Język rozliczenia': 'Settlement language',
  'Liczba miesięcy': 'Number of months', 'Liczba osób': 'Number of people', '2. Liczniki': '2. Meters', 'Stan na początek': 'Start reading', 'Stan na koniec': 'End reading',
  'szacunek': 'estimate', 'wcześniejszy': 'earlier', 'późniejszy': 'later', 'w tym korekta wymiany': 'incl. replacement correction',
  'To mieszkanie nie ma liczników – dodaj je w zakładce Liczniki albo rozlicz wg faktur / kwot ręcznych.': 'This property has no meters – add them in Meters or settle by invoices / manual amounts.',
  '3. Koszty do rozliczenia': '3. Costs to settle', 'Sposób': 'Method', 'Cennik / kwota': 'Price list / amount', 'nie rozliczam': 'not settled', 'wg liczników i cennika': 'by meters and price list',
  'wg faktur (proporcjonalnie do dni)': 'by invoices (pro rata by days)', 'kwota ręczna': 'manual amount', 'brak cennika – dodaj w Rozliczeniach → Cenniki': 'no price list – add one in Settlements → Price lists',
  'brak faktur z okresem w tym czasie': 'no invoices with a period in this time', '4. Zaliczki, potrącenia, kaucja': '4. Advances, deductions, deposit', 'Zaliczki wpłacone przez najemcę w okresie': 'Advances paid by the tenant in the period',
  'Suma transakcji „Opłaty od najemcy” z tego okresu – możesz poprawić.': 'Sum of “Tenant charges” transactions in this period – you can correct it.', 'Kaucja (zł)': 'Deposit (zł)',
  'Uwagi na dokumencie': 'Notes on the document', 'Potrącenia z kaucji / dodatkowe opłaty': 'Deductions from deposit / extra charges', 'Wynik': 'Result', '− zaliczki wpłacone': '− advances paid',
  'Nadpłata za media': 'Utilities overpaid', 'Niedopłata za media': 'Utilities underpaid', 'Najemca dopłaca': 'Tenant pays extra', 'Zwracamy najemcy': 'We refund the tenant', 'Kaucja do zwrotu': 'Deposit to return',
  'Najemca dopłaca ponad kaucję': 'Tenant pays on top of the deposit', 'zł/mc. Sugerowana zaliczka na kolejny okres': 'zł/month. Suggested advance for the next period',
  '↻ Pobierz dane dla okresu': '↻ Load data for the period', 'Pobierz dane dla okresu': 'Load data for the period', 'Zapisz': 'Save', 'Drukuj / PDF': 'Print / PDF', 'Zapisz dokument w OneDrive': 'Save document to OneDrive', 'Zaksięguj': 'Book',
  '„Zaksięguj” dodaje transakcję zwrotu kaucji / dopłaty najemcy i oznacza rozliczenie jako zamknięte.': '“Book” adds the deposit refund / tenant payment transaction and marks the settlement as closed.',
  'Dokumenty:': 'Documents:', 'Zapisano rozliczenie': 'Settlement saved', 'Pobrano odczyty, zaliczki i cenniki': 'Readings, advances and price lists loaded', 'Usunąć rozliczenie?': 'Delete the settlement?',
  'Sprawdź i zapisz transakcję. Rozliczenie oznaczone jako zaksięgowane.': 'Check and save the transaction. The settlement is marked as booked.', 'Rozliczenie': 'Settlement', 'Pozycja dodatkowa': 'Extra item',

  // ---- leases
  'Umowy najmu': 'Leases', '+ Nowa umowa': '+ New lease', 'Początek': 'Start', 'Koniec': 'End', 'Czynsz': 'Rent', 'Brak umów': 'No leases', 'Aktywna': 'Active', 'Zakończona': 'Ended', 'Przyszła': 'Upcoming',
  'Rozlicz media': 'Settle utilities', 'Nowa umowa': 'New lease', 'Umowa –': 'Lease –', 'Czynsz miesięczny (zł)': 'Monthly rent (zł)', 'Zaliczki na media (zł/mc)': 'Utility advances (zł/month)',
  'Kontakt': 'Contact', 'Skan umowy / protokół': 'Lease scan / handover protocol', 'koniec za': 'ends in', 'dni': 'days',

  // ---- partners & years
  'Rozliczenie wspólników – stan na koniec': 'Partner settlement – status at the end of', 'Udział': 'Share', 'Udział brutto': 'Gross share', 'Wpłaty / wypłaty netto': 'Net contributions / withdrawals',
  'NETTO – kapitał pozostały': 'NET – remaining capital', 'Do podziału': 'To distribute', 'Rezerwa': 'Reserve', 'Podsumowanie lat': 'Years summary', 'Marża': 'Margin',
  'Wpłaty/wypłaty wspólników': 'Partner contributions/withdrawals', 'Stan konta na koniec': 'Account balance at year end', 'przychody': 'income', 'media + koszty': 'utilities + costs', 'wynik': 'result',
  'sprawdź udziały w Ustawieniach': 'check the shares in Settings', 'Wynik narastająco': 'Cumulative result',

  // ---- settings
  'Mieszkania': 'Properties', '+ Mieszkanie': '+ Property', 'Adres': 'Address', 'Osoby': 'People', 'Brak mieszkań': 'No properties', 'Wspólnicy': 'Partners', '+ Wspólnik': '+ Partner',
  'Udziały ustawiasz osobno dla każdego mieszkania.': 'Shares are set separately for each property.', 'Kategorie': 'Categories', '+ Kategoria': '+ Category',
  'Dostawcy i konta online': 'Suppliers and online accounts', '+ Dostawca': '+ Supplier', 'Usługa': 'Service', 'Firma': 'Company', 'Strona': 'Website', 'Login / nr klienta': 'Login / customer no.',
  'Haseł tu nie zapisujemy – trzymajcie je we wspólnym menedżerze haseł.': 'We don\'t store passwords here – keep them in a shared password manager.',
  'Dane i synchronizacja': 'Data and sync', 'Dane w OneDrive:': 'Data in OneDrive:', 'plik': 'file', 'codzienna kopia w podfolderze': 'daily backup in the subfolder',
  'Tryb lokalny – dane są tylko w tej przeglądarce.': 'Local mode – the data is only in this browser.', 'Pobierz kopię danych (JSON)': 'Download a data backup (JSON)', 'Wczytaj dane z pliku JSON…': 'Load data from a JSON file…',
  'Wpisz 1 = dołącz (scal z obecnymi danymi), 2 = zastąp wszystkie dane': 'Type 1 = append (merge with current data), 2 = replace all data', 'Na pewno zastąpić wszystkie dane?': 'Really replace all data?', 'Wczytano dane': 'Data loaded',
  'Nowe mieszkanie': 'New property', 'Nazwa (krótka)': 'Name (short)', 'Powierzchnia m²': 'Area m²', 'Domyślna liczba osób': 'Default number of people', 'Rezerwa (zł)': 'Reserve (zł)',
  'Kwota pozostawiana na koncie, nie dzielona między wspólników.': 'Amount kept in the account, not distributed to partners.', 'Od kiedy': 'Since',
  'Zmiana statusu zapisuje się w historii – lata wstecz liczą się wg statusu z tamtego czasu.': 'Status changes are kept in a history – past years use the status that applied then.',
  'Kto mieszka (przy statusie „zamieszkane”)': 'Who lives there (for “lived in” status)', '— właściciel / inna osoba —': '— owner / other person —', 'Historia statusu': 'Status history',
  'Mieszkanie ma transakcje – nie można usunąć.': 'The property has transactions – it cannot be deleted.', 'Nowy wspólnik': 'New partner', 'Imię': 'First name', 'E-mail (konto Microsoft)': 'Email (Microsoft account)',
  'Nowa kategoria': 'New category', 'Typ': 'Type', 'Kategoria jest używana – zmień najpierw nazwę lub przenieś transakcje.': 'The category is in use – rename it or move the transactions first.',
  'Nowy dostawca': 'New supplier', 'np. Prąd': 'e.g. Electricity', 'Strona (logowanie)': 'Website (login)', 'Bez haseł!': 'No passwords!', 'Uwagi (nr konta do przelewu, tel.)': 'Notes (bank account for transfers, phone)',
  'Język': 'Language',

  // ---- users
  'Sprawdź udostępnienia OneDrive': 'Check OneDrive sharing', '+ Dodaj użytkownika': '+ Add user', 'Dodaj użytkownika': 'Add user',
  'Tylko osoby z tej listy mogą otworzyć aplikację. Dodanie osoby wysyła jej zaproszenie do folderu w OneDrive (edycja lub tylko podgląd – zgodnie z rolą). Dezaktywacja odbiera dostęp do folderu.': 'Only people on this list can open the app. Adding someone sends them an invitation to the OneDrive folder (edit or view only – according to their role). Deactivating removes their folder access.',
  'Osoba': 'Person', 'E-mail (konto Microsoft)': 'Email (Microsoft account)', 'Rola': 'Role', 'Dostęp do OneDrive': 'OneDrive access', 'Ostatnio': 'Last seen', 'to Ty': 'you',
  'właściciel folderu': 'folder owner', 'zaproszony': 'invited', 'brak zaproszenia': 'not invited', 'brak dostępu w OneDrive': 'no OneDrive access', 'może edytować': 'can edit', 'może wyświetlać': 'can view',
  'niezgodne z rolą': 'does not match the role', 'Nieaktywni': 'Inactive', 'wyłączony': 'deactivated', 'Kto ma dostęp do folderu w OneDrive': 'Who has access to the OneDrive folder',
  'Osoba / link': 'Person / link', 'Uprawnienie': 'Permission', 'Na liście użytkowników': 'On the user list', 'nie': 'no', 'Dodaj jako użytkownika': 'Add as user', 'Odbierz dostęp': 'Remove access',
  'każdy z linkiem': 'anyone with the link', 'edycja': 'edit', 'podgląd': 'view', 'Brak udostępnień.': 'No shares.',
  'Osoby z dostępem w OneDrive, których nie ma na liście, i tak nie otworzą aplikacji – ale mogą otworzyć pliki w OneDrive. Linki „każdy z linkiem” najlepiej usunąć.': 'People with OneDrive access who are not on the list cannot open the app – but they can open the files in OneDrive. “Anyone with the link” links are best removed.',
  'Role': 'Roles', 'Wszystko, w tym zarządzanie administratorami. Tylko jeden – właściciel folderu w OneDrive. Nie można go usunąć.': 'Everything, including managing administrators. Only one – the owner of the OneDrive folder. Cannot be removed.',
  'Wszystko oprócz zmian właściciela i innych administratorów: użytkownicy, mieszkania, wspólnicy, kategorie, dane.': 'Everything except changing the owner and other administrators: users, properties, partners, categories, data.',
  'Wpisuje i poprawia transakcje, faktury, odczyty, umowy i rozliczenia. Bez ustawień i użytkowników.': 'Enters and edits transactions, invoices, readings, leases and settlements. No settings or users.',
  'Widzi wszystko, niczego nie zmienia. W OneDrive dostaje dostęp tylko do odczytu.': 'Sees everything, changes nothing. Gets read-only access in OneDrive.',
  'Historia zmian (ostatnie 60)': 'Change history (last 60)', 'Kiedy': 'When', 'Kto': 'Who', 'Co': 'What', 'usunięto': 'deleted', 'Brak zmian od momentu importu danych.': 'No changes since the data import.',
  'Użytkownik': 'User', 'Odczyt': 'Reading', 'Dostawca ': 'Supplier',
  'Nowy użytkownik': 'New user', 'Imię i nazwisko': 'Full name', 'E-mail konta Microsoft': 'Microsoft account email', 'Dokładnie ten adres, którym osoba loguje się do Microsoft / OneDrive.': 'Exactly the address the person uses to sign in to Microsoft / OneDrive.',
  'Wspólnik (opcjonalnie)': 'Partner (optional)', '— nie jest wspólnikiem —': '— not a partner —', 'Wyślij zaproszenie do folderu w OneDrive (e-mail od Microsoft)': 'Send an invitation to the OneDrive folder (email from Microsoft)',
  'Wiadomość w zaproszeniu': 'Invitation message', 'Dodaj': 'Add', 'Wpisz poprawny e-mail.': 'Enter a valid email.', 'Ten e-mail jest już na liście (sprawdź też nieaktywnych).': 'This email is already on the list (check inactive users too).',
  'Dodać użytkownika mimo to (bez dostępu do OneDrive)?': 'Add the user anyway (without OneDrive access)?', 'Tego użytkownika może zmieniać tylko właściciel.': 'Only the owner can change this user.',
  'Dezaktywuj i odbierz dostęp': 'Deactivate and remove access', 'Przywróć': 'Restore', 'Przywrócono – pamiętaj o ponownym zaproszeniu w OneDrive, jeśli dostęp był odebrany.': 'Restored – remember to invite them again in OneDrive if their access was removed.',
  'Odebrać ten dostęp do folderu w OneDrive?': 'Remove this access to the OneDrive folder?', 'Dostęp odebrany': 'Access removed', 'Sprawdzanie…': 'Checking…', 'Masz dostęp tylko do podglądu.': 'You have view-only access.',
  'Tę zmianę może zrobić tylko administrator.': 'Only an administrator can make this change.', 'Udostępnianie działa tylko z OneDrive.': 'Sharing works only with OneDrive.',

  // ---- forms & generic
  'Anuluj': 'Cancel', 'Usuń': 'Delete', 'Na pewno usunąć?': 'Really delete?', 'Zapisywanie': 'Saving', 'Uzupełnij pole:': 'Fill in the field:', 'Mieszkanie *': 'Property *',
  'Wartość zł': 'Value zł', 'Termin:': 'Due:', 'nie dotyczy': 'not applicable', 'tak': 'yes', 'Tak': 'Yes', 'Nie': 'No', 'Szczegóły': 'Details',  // ---- added after the coverage scan
  'Dodaj fakturę': 'Add invoice', 'Odczyty': 'Readings', 'Nowe rozliczenie': 'New settlement', 'pozycja': 'item', 'Nowa umowa ': 'New lease',
  'Okres rozliczeniowy od': 'Billing period from', 'Okres rozliczeniowy do': 'Billing period to', 'Okres rozliczeniowy faktury': 'Invoice billing period',
  'Ujemna = nadpłata / korekta na plus.': 'Negative = overpayment / credit note.', 'automatycznie wg rodzaju': 'automatic by type', 'Puste = czas nieokreślony': 'Empty = open-ended',
  'Zapisze się w OneDrive: Mieszkania/Faktury/rok/': 'Will be saved in OneDrive: Mieszkania/Faktury/year/',
  'Stany pobrane z zakładki Liczniki na daty okresu. „Szacunek” = brak odczytu z tego dnia, wartość wyliczona między odczytami – najlepiej zrobić odczyt w dniu wyprowadzki. Możesz wpisać stan ręcznie.': 'Readings taken from Meters for the period dates. “Estimate” = no reading on that day, value interpolated between readings – best take a reading on move-out day. You can enter a reading manually.',
  'Inne pozycje (szkody, braki, sprzątanie; ujemna = na korzyść najemcy)': 'Other items (damage, missing items, cleaning; negative = in the tenant\'s favour)',
  'Netto dodatnie = wspólnikowi należą się jeszcze pieniądze; ujemne = wypłacił więcej niż jego udział. Kontrola (netto + rezerwa − stan konta):': 'Positive net = the partner is still owed money; negative = they withdrew more than their share. Check (net + reserve − account balance):',
  'zgodne': 'matches', 'ostatni wcześniejszy odczyt': 'last earlier reading', 'najbliższy późniejszy odczyt': 'next later reading', 'pierwszy odczyt': 'first reading', 'jedn.': 'units',
  // ---- v1.5 per-property folders and access
  'Brak dostępu do folderu. Jeśli dostałeś(-aś) nowe zaproszenie do konkretnego mieszkania, otwórz link z tego e-maila. Sprawdź też, czy jesteś zalogowany(-a) na to samo konto Microsoft.': 'No access to the folder. If you received a new invitation to a specific property, open the link from that email. Also check that you are signed in with the same Microsoft account.',
  '— brak dostępu —': '— no access —', 'Właściciela nie można zmienić.': 'The owner cannot be changed.', 'Administratorów może zmieniać tylko właściciel.': 'Only the owner can change administrators.',
  'Administratora może zmienić tylko właściciel': 'Only the owner can change an administrator',
  'Cześć! Zapraszam do aplikacji Cavemasta 3000 (nasze mieszkania).': 'Hi! I am inviting you to the Cavemasta 3000 app (our properties).',
  'Wyślij zaproszenie do folderu w OneDrive (e-mail od Microsoft)': 'Send an invitation to the OneDrive folder (email from Microsoft)', 'Wiadomość w zaproszeniu': 'Invitation message',
  'Folder główny (wszystkie mieszkania!)': 'Main folder (all properties!)', 'Folder': 'Folder',
  'Osobny folder i dostęp dla każdego mieszkania': 'A separate folder and access for each property',
  'Teraz wszystkie mieszkania są w jednym pliku w folderze': 'Right now all properties are in one file in the folder',
  '– kto ma dostęp do folderu, widzi wszystko. Po podziale każde mieszkanie dostanie własny folder w OneDrive i własną listę osób.': '– anyone with access to the folder sees everything. After the split each property gets its own OneDrive folder and its own list of people.',
  'Kopia całych danych w': 'A copy of all data in', 'Nowe foldery:': 'New folders:',
  '– z danymi, załącznikami (nowymi) i obecną listą osób.': '– with their data, attachments (new ones) and the current list of people.',
  '– z danymi, załącznikami i obecną listą osób.': '– with their data, attachments and the current list of people.',
  'Osoby z listy dostają zaproszenia e-mail do folderów swoich mieszkań (z linkiem do aplikacji).': 'People on the list get email invitations to the folders of their properties (with a link to the app).',
  'Dostęp do folderu głównego zostaje odebrany – potem w tabeli wybierzesz, kto widzi które mieszkanie.': 'Access to the main folder is removed – afterwards you choose in the table who sees which property.',
  'Stary wspólny plik zostaje jako archiwum (zmieniona nazwa).': 'The old shared file is kept as an archive (renamed).',
  'Podziel na osobne foldery': 'Split into separate folders',
  'Podzielić dane na osobne foldery dla każdego mieszkania? Osoby z listy dostaną nowe zaproszenia, a dostęp do folderu głównego zostanie odebrany.': 'Split the data into a separate folder for each property? People on the list will get new invitations and access to the main folder will be removed.',
  'Gotowe – dane podzielone': 'Done – data split', 'Otwórz ponownie': 'Reopen', 'Udostępnienia…': 'Sharing…',
  'Każde mieszkanie ma osobny folder w OneDrive i osobną listę osób. Wybierz rolę w kolumnie mieszkania – aplikacja wyśle zaproszenie do tego folderu (albo odbierze dostęp). Osoba widzi tylko mieszkania, w których ma rolę.': 'Each property has its own OneDrive folder and its own list of people. Choose a role in the property column – the app sends an invitation to that folder (or removes access). A person sees only the properties where they have a role.',
  'Linki do aplikacji dla mieszkań': 'App links for properties', 'Kopiuj link': 'Copy link', 'Link skopiowany': 'Link copied',
  'Zaproszenie e-mail zawiera już ten link. Możesz go też wysłać ręcznie – osoba z dostępem do folderu otworzy nim mieszkanie w aplikacji.': 'The invitation email already contains this link. You can also send it yourself – a person with access to the folder opens the property in the app with it.',
  'Kto ma dostęp do folderów w OneDrive': 'Who has access to the OneDrive folders',
  'Właściciel (główny admin)': 'Owner (top admin)',
  'Właściciel folderów w OneDrive. Wszystko we wszystkich swoich mieszkaniach, w tym administratorzy i nowe mieszkania. Nie można go usunąć.': 'Owner of the OneDrive folders. Everything in all of their properties, including administrators and new properties. Cannot be removed.',
  'W danym mieszkaniu: wszystko oprócz zmian właściciela i innych administratorów – osoby, ustawienia, wspólnicy, kategorie, dane.': 'In a given property: everything except changes to the owner and other administrators – people, settings, partners, categories, data.',
  'W danym mieszkaniu: wpisuje i poprawia transakcje, faktury, odczyty, umowy i rozliczenia.': 'In a given property: enters and edits transactions, invoices, readings, leases and settlements.',
  'W danym mieszkaniu: widzi wszystko, niczego nie zmienia. W OneDrive dostęp tylko do odczytu.': 'In a given property: sees everything, changes nothing. Read-only access in OneDrive.',
  'Mieszkanie jest dla tej osoby niewidoczne – OneDrive nie pozwala otworzyć jego folderu.': 'The property is invisible to this person – OneDrive does not let them open its folder.',
  'Osoby z dostępem w OneDrive, których nie ma na liście, i tak nie otworzą aplikacji – ale mogą otworzyć pliki w OneDrive. Linki „każdy z linkiem” najlepiej usunąć. Udostępnienie folderu głównego daje dostęp do wszystkich mieszkań.': 'People with OneDrive access who are not on the list cannot open the app – but they can open the files in OneDrive. “Anyone with the link” links are best removed. Sharing the main folder gives access to all properties.',
  'Załączniki dodane wcześniej zostają w folderze głównym (widzi je tylko właściciel).': 'Attachments added earlier stay in the main folder (only the owner sees them).',
  'Stary wspólny plik danych zachowany jako archiwum (zmieniona nazwa).': 'The old shared data file was kept as an archive (renamed).',
  'w każdym folderze · codzienna kopia w podfolderze': 'in each folder · daily copy in the subfolder', 'Dane w OneDrive:': 'Data in OneDrive:', 'plik': 'file',
  'Mieszkanie dodane – osobny folder w OneDrive': 'Property added – a separate OneDrive folder',
  'Nowe mieszkanie (nowy folder) może dodać tylko właściciel.': 'Only the owner can add a new property (new folder).',
  'Brak dostępnych mieszkań.': 'No properties available.', 'Nie udało się otworzyć danych.': 'Could not open the data.',
  'Wybierz najpierw mieszkanie (u góry).': 'Choose a property first (at the top).', 'Brak folderu głównego.': 'No main folder.',
  'Dane są już podzielone na osobne foldery.': 'The data is already split into separate folders.', 'Brak mieszkań do podziału.': 'No properties to split.',
  'Tworzenie folderu w OneDrive…': 'Creating the OneDrive folder…',
  'Wszystkie mieszkania są w jednym wspólnym pliku. Aby każde mieszkanie miało osobny folder i osobny dostęp – zobacz zakładkę': 'All properties are in one shared file. To give each property a separate folder and separate access – see the tab',
};

// sentences with variable parts
const PATTERNS = [
  [/^(.+) \*$/, (m, a) => `${tr(a)} *`],
  [/^— wszystkie: (.+)$/, (m, a) => `— all: ${tr(a)}`],
  [/^Rok (\d{4}) \+ niezapłacone$/, 'Year $1 + unpaid'],
  [/^\((\d{4}-\d\d-\d\d)\) · średnio (.+)\/dzień$/, '($1) · average $2/day'],
  [/^(Przychody|Wynik|Media \+ koszty|Koszty|Media) (-?[\d\s,]+(?: zł)?)$/, (m, a, n) => `${tr(a)} ${n}`],
  [/^wyliczone: (.+) – możesz zaokrąglić$/, 'calculated: $1 – you can round it'],
  [/^Szczegóły: (.+?) – (.+)$/, (m, a, b) => `Details: ${tr(a)} – ${b}`],
  [/^Rzeczywiste koszty mediów: (.+) zł\/mc\. Sugerowana zaliczka na kolejny okres:$/, 'Actual utility costs: $1 zł/month. Suggested advance for the next period:'],
  [/^(.+) \((kWh|m³|jedn\.)\)$/, (m, a, u) => `${tr(a)} (${u === 'jedn.' ? 'units' : u})`],
  [/^(.+): (-?[\d,]+) zł (.+)$/, (m, a, n, basis) => `${a}: ${n} zł ${tr(basis)}`],
  [/^(.+) – sprawdź$/, (m, a) => `${a} – check`],
  [/^Umowa (.+) kończy się za (\d+) dni \((.+)\)\.$/, 'Lease $1 ends in $2 days ($3).'],
  [/^(Po terminie|Do zapłaty): (.+?)(?: \(termin (.+)\))?\.$/, (m, a, b, c) => `${a === 'Po terminie' ? 'Overdue' : 'To pay'}: ${b}${c ? ` (due ${c})` : ''}.`],
  [/^(.+): brak odczytów liczników w tym miesiącu\.$/, '$1: no meter readings this month.'],
  [/^(.+): czynsz za (\d\d\.\d{4}) – wpłynęło (.+) z (.+) zł\.$/, '$1: rent for $2 – received $3 of $4 zł.'],
  [/^(.+): mieszkanie puste(?: od (.+?))? – dodaj umowę, gdy znajdzie się najemca\.$/, (m, a, d) => `${a}: vacant${d ? ' since ' + d : ''} – add a lease when you find a tenant.`],
  [/^(.+): status „wynajmowane”, ale brak aktywnej umowy – dodaj umowę albo zmień status\.$/, '$1: marked as rented but has no active lease – add a lease or change the status.'],
  [/^Przychody (\d{4})$/, 'Income $1'], [/^Wynik (\d{4})$/, 'Result $1'], [/^Media \+ koszty (\d{4})$/, 'Utilities + costs $1'], [/^Razem (\d{4})$/, 'Total $1'],
  [/^Stan konta \(koniec (\d{4})\)$/, 'Account balance (end of $1)'], [/^(.+) – kapitał netto$/, '$1 – net capital'], [/^marża (.+)$/, 'margin $1'], [/^początek roku (.+)$/, 'start of year $1'],
  [/^media (.+) · koszty (.+)$/, 'utilities $1 · costs $2'], [/^Rok (\d{4}) miesiąc po miesiącu – (.+)$/, (m, y, a) => `${y} month by month – ${tr(a)}`],
  [/^Transakcje (\d{4}|\(wszystkie lata\)) – (.+)$/, (m, y, a) => `Transactions ${tr(y)} – ${tr(a)}`], [/^Faktury i rachunki – (.+)$/, (m, a) => `Invoices and bills – ${tr(a)}`],
  [/^Umowy najmu – (.+)$/, (m, a) => `Leases – ${tr(a)}`], [/^Rozliczenie wspólników – stan na koniec (\d{4}) – (.+)$/, (m, y, a) => `Partner settlement – end of ${y} – ${tr(a)}`],
  [/^(\d+) pozycji · przychody$/, '$1 items · income'], [/^Udział (.+)$/, 'Share $1'], [/^Udział (.+) \(%\)$/, 'Share $1 (%)'],
  [/^· średnio (.+)\/dzień$/, '· average $1/day'], [/^średnio (.+)\/dzień$/, 'average $1/day'], [/^Mieszka: (.+)$/, 'Lives here: $1'],
  [/^Zaproszenie wysłane do (.+)$/, 'Invitation sent to $1'], [/^(.+) – dostęp wyłączony$/, '$1 – access removed'], [/^wyłączony (.+)$/, 'deactivated $1'], [/^Nieaktywni \((\d+)\)$/, 'Inactive ($1)'],
  [/^Nie udało się wysłać zaproszenia: (.+)$/, 'Could not send the invitation: $1'], [/^Nie udało się odebrać dostępu w OneDrive: (.+) – zrób to ręcznie w OneDrive\.$/, 'Could not remove OneDrive access: $1 – do it manually in OneDrive.'],
  [/^Rola w aplikacji zmieniona, ale nie udało się zmienić uprawnienia w OneDrive: (.+)$/, 'App role changed, but the OneDrive permission could not be changed: $1'],
  [/^OneDrive: (edycja|podgląd) – niezgodne z rolą$/, (m, a) => `OneDrive: ${a === 'edycja' ? 'edit' : 'view'} – does not match the role`],
  [/^Link „(edycja|podgląd)” \((.+)\)$/, (m, a, b) => `Link “${a === 'edycja' ? 'edit' : 'view'}” (${tr(b)})`],
  [/^Udziały muszą sumować się do 100% \(teraz (.+)%\)\.$/, 'Shares must add up to 100% (now $1%).'], [/^Uzupełnij pole: (.+)$/, (m, f) => `Fill in the field: ${tr(f)}`],
  [/^Błąd: (.+)$/, 'Error: $1'], [/^Błąd połączenia: (.+)$/, 'Connection error: $1'], [/^Błąd widoku: (.+)$/, 'View error: $1'], [/^Nie mogę otworzyć folderu (.+)$/, 'Cannot open the folder $1'],
  [/^Wysyłanie pliku: (.+)$/, 'Uploading file: $1'], [/^OneDrive (\d\d:\d\d)$/, 'OneDrive $1'], [/^Ostatni odczyt:$/, 'Last reading:'], [/^Cennik – (.+)$/, 'Price list – $1'], [/^Umowa – (.+)$/, 'Lease – $1'],
  [/^Odczyty liczników – (.+)$/, 'Meter readings – $1'], [/^Moje dane – folder „(.+)” w moim OneDrive$/, 'My data – the “$1” folder in my OneDrive'], [/^(.+) \(od (.+)\)$/, (m, a, d) => `${tr(a)} (from ${d})`],
  [/^Cavemasta 3000 · v(.+)$/, 'Cavemasta 3000 · v$1'], [/^(.+) od (\d{4}-\d\d-\d\d)$/, (m, a, d) => `${tr(a)} since ${d}`], [/^(\d{4}-\d\d-\d\d) – (.+)$/, (m, d, a) => `${d} – ${tr(a)}`],
  // v1.5
  [/^folder: (.+)$/, 'folder: $1'], [/^(.+) \((.+)\) – wyłączony$/, (m, a, b) => `${a} (${tr(b)}) – deactivated`],
  [/^(.+) \((Edytor|Administrator|Tylko podgląd|Właściciel \(główny admin\))\)$/, (m, a, b) => `${a} (${tr(b)})`],
  [/^Kopia całych danych: (.+)$/, 'A copy of all data: $1'],
  [/^Folder „(.+)”: (\d+) transakcji, (\d+) faktur, (\d+) odczytów\.$/, 'Folder “$1”: $2 transactions, $3 invoices, $4 readings.'],
  [/^Przeniesiono folder z załącznikami: (.+)$/, 'Moved the attachments folder: $1'],
  [/^Zaproszenie do „(.+)” wysłane: (.+)$/, 'Invitation to “$1” sent: $2'],
  [/^⚠ Nie udało się zaprosić (\S+) do „(.+)”: (.+)$/, '⚠ Could not invite $1 to “$2”: $3'],
  [/^Odebrano dostęp do folderu głównego: (.+)$/, 'Removed access to the main folder: $1'],
  [/^⚠ Nie udało się odebrać dostępu (\S+): (.+)$/, '⚠ Could not remove access $1: $2'],
  [/^Rola w aplikacji zmieniona, ale nie udało się zmienić uprawnienia w OneDrive: (.+)$/, 'Role changed in the app, but the OneDrive permission could not be changed: $1'],
  [/^Folder „(.+)”…$/, 'Folder “$1”…'],
];

// exact match first (keeping surrounding spaces and punctuation), then patterns
const EDGE = /^([\s·–:,.()+−\-*]*)(.*?)([\s·–:,.()*…]*)$/s;
export function tr(text) {
  if (LANG !== 'en' || !text) return text;
  if (Object.prototype.hasOwnProperty.call(EN, text)) return EN[text];
  const t = text.trim();
  if (!t || !/[A-Za-zĄĆĘŁŃÓŚŹŻąćęłńóśźż]/.test(t)) return text;
  const lead = text.slice(0, text.indexOf(t)), trail = text.slice(text.indexOf(t) + t.length);
  if (Object.prototype.hasOwnProperty.call(EN, t)) return lead + EN[t] + trail;
  for (const [re, rep] of PATTERNS) if (re.test(t)) return lead + t.replace(re, rep) + trail;
  const [, a, core, b] = t.match(EDGE);
  if (core && Object.prototype.hasOwnProperty.call(EN, core)) return lead + a + EN[core] + b + trail;
  return text;
}
export const t = tr;

// translate everything rendered under a root element
export function translate(root) {
  if (LANG !== 'en' || !root) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: (n) => (n.parentElement && n.parentElement.closest('textarea,script,style,[data-raw],#print') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT) });
  const nodes = []; while (w.nextNode()) nodes.push(w.currentNode);
  for (const n of nodes) { const v = tr(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; }
  root.querySelectorAll('[placeholder],[title]').forEach((el) => {
    for (const at of ['placeholder', 'title']) { const v = el.getAttribute(at); if (v) { const x = tr(v); if (x !== v) el.setAttribute(at, x); } }
  });
}

// native dialogs
const _confirm = window.confirm.bind(window), _prompt = window.prompt.bind(window), _alert = window.alert.bind(window);
if (LANG === 'en') {
  window.confirm = (m) => _confirm(tr(String(m)));
  window.prompt = (m, d) => _prompt(tr(String(m)), d);
  window.alert = (m) => _alert(tr(String(m)));
}
