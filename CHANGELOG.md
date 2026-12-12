# Changelog

Changelog emails: sent to Marek after every 5 versions. v1.1–v1.5 emailed on 2026-12-12; next one after v1.10.

## v1.5 – 2026-12-12 – Claude
- Each property can have its own OneDrive folder and its own list of people: a person sees only the properties where they have a role (owner, admin, editor or viewer – per property).
- Users screen: a table of people × properties to set roles; the app sends invitations to the right folder, with a direct app link for that property. One-time button "Podziel na osobne foldery" splits the current shared file (backup first, old file kept as an archive).
- A new property added by the owner gets its own folder automatically. Fixed: in forms, fast typing could jump back to the first field.

## v1.4 – 2026-12-12 – Claude
- English version: a PL | EN switch in the top bar and at the bottom of every screen; each person's choice is remembered on their device.
- All screens, forms, messages and warnings are translated. Data people type in (names, descriptions, price-list items) stays as entered.
- Translations live in one file (js/i18n.js), so new texts are easy to add.

## v1.3 – 2026-12-12 – Claude
- Each property has a status: rented, vacant, or lived in by the owner / a shareholder (who), with a "since" date and history.
- The status is shown on the dashboard and in Settings. Rent and meter reminders apply only while rented; a vacant flat gets a reminder instead.
- New warning when a property is marked as rented but has no active lease.

## v1.2 – 2026-12-12 – Claude
- New name: **Cavemasta 3000**. Web address, OneDrive folder and data stay the same.
- New visual identity "ink & brass": Fraunces + Inter fonts, warm paper background, consistent line icons on tabs, headings, buttons, tiles and meters.
- Buttons, fields and cards are rectangles with continuous (G2/squircle) corners, in Chrome and Edge; other browsers show classic rounded corners.

## v1.1 – 2026-12-12 – Claude
- Development rules added (CLAUDE.md): lock while editing, backup to OneDrive before any change, Marek's approval first.
- Version numbering and this changelog introduced.
- The app now shows its version number at the bottom of the screen.

## v1.0 – 2026-12-12 – baseline
- The app as it was before version numbering: transactions, invoices, meters, tenant settlements, leases,
  partners and years, settings, OneDrive sync, and user management with roles (owner, admin, editor, viewer).
