# Cavemasta 3000 – development rules

The app is called **Cavemasta 3000**. The repository, the GitHub Pages address, the OneDrive folder `Mieszkania`
and the data file `mieszkania-data.json` keep their technical names – do not rename them (it would disconnect the data and the Microsoft sign-in).

These rules apply to every change of the app code in this repository, by Claude or by any other developer.
The app owner is Marek (top admin). Answer him in English. The app UI is in Polish.

## 1. Lock first
- Before any action, fetch `origin/main` and check for `DEV_LOCK.md`.
  - If it exists and was created by someone else, **stop**. Tell Marek who holds the lock, since when and for what. Do not edit.
  - If it is older than 24 hours, treat it as probably forgotten, but **ask Marek** before removing it.
- To start work, create `DEV_LOCK.md` (who, since when in UTC, what) and commit and push it **before** editing anything else.
- When the work is finished (or abandoned), delete `DEV_LOCK.md` in the final commit and push.
- If a push is rejected because someone else pushed, stop and tell Marek. Never force-push over someone else's work.

## 2. Back up, draft, ask
Before changing or rewriting anything:
1. Zip the current version (`git archive --format=zip -o Mieszkania-app-vX.Y.zip HEAD`).
2. Upload it to Marek's OneDrive: `Mieszkania › Wersje aplikacji` (Microsoft 365 connector, personal account).
   If the connector is not available, stop and tell Marek. Do not skip the backup.
3. Show Marek the draft: what changes, which files, risks. Then **wait for his explicit approval**.
   Nothing is committed or pushed (apart from the lock) without approval.

## 3. Versions and changelog
- The current version is in the `VERSION` file (format `1.N`). Each approved change increases it by one step: 1.1 → 1.2 → 1.3 …
  The app shows it at the bottom of the screen (it reads the `VERSION` file).
- Add an entry at the top of `CHANGELOG.md`: version, date, who, and 2–3 lines in plain language about what changed for the users.
- Every 5th version (1.5, 1.10, 1.15 …), email Marek the changelog entries of those 5 versions, each with a short summary,
  using the Gmail connector (from and to his own Gmail address). Note in CHANGELOG.md that the email was sent.
  If the connector is not available, tell Marek instead of skipping it.

## 4. Order of work after approval
lock → backup → (approval) → change → test → bump `VERSION` → `CHANGELOG.md` → commit → remove lock → push → email if due.

## Never
- Never commit `mieszkania-data*.json` or any other private data (see `.gitignore`).
- Never store passwords in the app or in the repository.
- Never put model identifiers in commits, code or docs.

## Technical notes
- Static app (vanilla JS modules) hosted on GitHub Pages: https://shoovarath.github.io/Mieszkania/
- Data lives in the OneDrive folder `Mieszkania` (`mieszkania-data.json`). Microsoft Graph is used via MSAL (see `js/store.js`).
- Since v1.5 each property can live in its own subfolder (`Mieszkania/<property>/mieszkania-data.json`); `js/workspace.js` merges them and routes writes. Roles are per property: `js/ctx.js` and `js/users.js`.
- Translations (PL → EN): `js/i18n.js` – add every new Polish UI text there.
