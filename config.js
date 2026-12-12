// === Konfiguracja aplikacji ===
// clientId: "Application (client) ID" z rejestracji aplikacji w Microsoft Entra (patrz README.md, krok 2).
// Bez clientId aplikacja działa tylko w trybie lokalnym (dane w tej przeglądarce).
export const CONFIG = {
  clientId: '38563a0c-9928-4be8-86dc-d43123655b0d',
  // 'consumers' = prywatne konta Microsoft (outlook.com, hotmail, dowolny e-mail zarejestrowany jako konto Microsoft)
  authority: 'https://login.microsoftonline.com/consumers',
  // nazwa folderu w OneDrive właściciela danych
  ownerFolder: 'Mieszkania',
};
