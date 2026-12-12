# Cavemasta 3000 – apartment management web app

(The repository, the web address and the OneDrive folder keep the technical name `Mieszkania`.)

A browser app for Anna, Marek and Jarek. **All data lives in a OneDrive folder** (Marek's), shared with the other two:

```
OneDrive/Mieszkania/
  mieszkania-data.json        ← all records (transactions, leases, meters, invoices, settlements…)
  Kopie/                      ← automatic daily backup of the data file
  Faktury/2026/…              ← invoice PDFs / photos uploaded from the app
  Liczniki/<mieszkanie>/2026/ ← meter photos
  Umowy/<mieszkanie>/         ← lease scans
  Rozliczenia/<mieszkanie>/   ← tenant settlement documents
  Załączniki/2026/Transakcje/ ← receipts
```

The app itself is just static files (HTML/JS/CSS). It holds no data and no secrets, so it can be hosted for free on GitHub Pages. Everyone signs in with their own Microsoft account; the app reads and writes the OneDrive folder through Microsoft Graph with their permissions.

## One-time setup (≈ 30 min, done by the folder owner)

### 1. Host the app on GitHub Pages
1. Create a free account at github.com (if you don't have one).
2. **New repository** → name `mieszkania` → Public → Create.
3. **Add file → Upload files** → drag in everything from this folder (`index.html`, `redirect.html`, `config.js`, `css/`, `js/`, `vendor/`, `README.md`). **Do not upload `mieszkania-data.json`** – that goes to OneDrive only.
4. Repository **Settings → Pages** → Source: *Deploy from a branch* → Branch `main`, folder `/ (root)` → Save.
5. After a minute the app is at `https://<your-github-name>.github.io/mieszkania/`.

### 2. Register the app with Microsoft (gives you a Client ID)
1. Go to <https://portal.azure.com> → search **App registrations** → **New registration**.
   Sign in with the same personal Microsoft account that owns the OneDrive.
   If Azure asks you to create a (free) Azure account / directory first, do it – app registrations themselves cost nothing.
2. Name: `Mieszkania`.
3. Supported account types: **Personal Microsoft accounts only**.
4. Redirect URI: platform **Single-page application (SPA)**, URI
   `https://<your-github-name>.github.io/mieszkania/redirect.html`
5. **Register**, then copy **Application (client) ID**.
6. **API permissions → Add a permission → Microsoft Graph → Delegated** → tick `Files.ReadWrite.All` (and keep `User.Read`) → Add.
   No admin consent is needed; each person approves it at first sign-in.

### 3. Put the Client ID into the app
On GitHub open `config.js` → ✏️ edit → paste the ID into `clientId: '...'` → Commit.

### 4. Create the data folder and load your history
1. Open the app → **Zaloguj kontem Microsoft** → approve the permissions.
2. Choose **Moje dane – folder „Mieszkania” w moim OneDrive**. The app creates the folder.
3. Choose **Wczytaj plik mieszkania-data.json** and pick the file `mieszkania-data.json` (your 2020–2026 history converted from the Excel file).

### 5. Share with Jarek and Anna
1. In OneDrive (onedrive.live.com) select the **Mieszkania** folder → **Share** → enter Jarek's and Anna's e-mail addresses → set **Can edit** → Send.
   Their e-mail addresses must be Microsoft accounts (they can create a free one with any e-mail at account.microsoft.com).
2. They open the app link, sign in, paste the folder link from the invitation e-mail into **Folder udostępniony mi** → **Połącz**.
3. On phones: open the app in Safari/Chrome → *Add to Home Screen*.

## How sync works
- Every change is saved to `mieszkania-data.json` within about a second. A badge in the top bar shows the status.
- If two people save at the same time, the app detects it (ETag) and merges both changes record by record. Nobody's entry is lost.
- Other people's changes appear when you switch back to the tab, or after at most a minute.
- Offline edits are kept in the browser and uploaded when you're back online.
- History: the `Kopie` folder gets one copy per day, and OneDrive's own *Version history* on the data file keeps older versions.

## Local / demo mode
Without a Client ID (or by choosing *Tryb lokalny*) the app works with data stored only in that browser. Use **Ustawienia → Wczytaj dane z pliku JSON** to load `mieszkania-data.json` there, for a test run.

## Files
- `js/calc.js` – all calculations (results, partner settlement, meters, tariffs, tenant settlement).
- `js/store.js` – OneDrive / Graph sync, merge, uploads.
- `js/views.js`, `js/settle.js` – screens.
- `vendor/` – Microsoft Authentication Library (MSAL) v5, bundled locally (MIT licence).

## Users and roles

Only people on the list in **Użytkownicy** (Users) can open the app with OneDrive data.

| Role | Can do |
|---|---|
| Właściciel (owner, top admin) | Everything, including managing administrators. This is the owner of the OneDrive folder. Added automatically the first time the owner opens the app. Cannot be removed. |
| Administrator | Everything except changing the owner or other administrators. |
| Edytor (editor) | Enters and edits transactions, invoices, readings, leases and settlements. No settings, no users. |
| Tylko podgląd (viewer) | Sees everything, changes nothing. Gets read-only access to the OneDrive folder. |

- **Adding a user** sends a Microsoft email inviting them to the OneDrive folder (edit or view, according to the role). Use the exact email they sign in to Microsoft with.
- **Deactivating a user** removes their OneDrive access and blocks them in the app.
- **Sprawdź udostępnienia OneDrive** (Check OneDrive sharing) lists everyone who has access to the folder. Use it to remove old shares or "anyone with the link" links.
- **Historia zmian** (Change history) shows who changed what recently.

Read vs. write is enforced by OneDrive itself. The difference between admin and editor is enforced by the app.
