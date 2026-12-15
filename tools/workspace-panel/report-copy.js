// Translate exact built-in labels only. Keep the evidence and saved source untouched.
const polish = new Map([
  ["Lodash version affected by GHSA-35jh-r3h4-6jhm", "Wersja Lodash objęta ostrzeżeniem GHSA-35jh-r3h4-6jhm"],
  ["Update lodash to at least 4.17.21, refresh the lockfile in your workflow and check compatibility. The agent does not install dependencies.",
    "Zaktualizuj lodash do wersji co najmniej 4.17.21, odśwież plik blokady wersji i sprawdź zgodność. Agent nie instaluje zależności."],
  ["TLS certificate verification disabled", "Wyłączona weryfikacja certyfikatu TLS"],
  ["Enable certificate verification and configure trusted CAs. Review the usage context.",
    "Włącz weryfikację certyfikatu i skonfiguruj zaufane urzędy certyfikacji. Sprawdź, gdzie używane jest to ustawienie."],
  ["Possible hard-coded secret", "Możliwy sekret zapisany w kodzie"],
  ["Validate locally. If this is a real secret, revoke it and move it to a secret manager. Do not validate the value with a provider.",
    "Sprawdź wartość lokalnie, bez wysyłania jej do dostawcy. Jeśli to prawdziwy sekret, unieważnij go i umieść nowy w menedżerze sekretów."],
  ["Dynamic execution through eval", "Dynamiczne wykonywanie kodu przez eval"],
  ["Replace eval with a data parser or an explicit operation map. Verify the data flow.",
    "Zastąp eval parserem danych lub jawną mapą operacji. Sprawdź przepływ danych."],
  ["Unverified HTML injection sink (dangerouslySetInnerHTML)", "Wstawianie niezweryfikowanego HTML (dangerouslySetInnerHTML)"],
  ["Ensure content is strictly static or sanitized before rendering, or replace with structured DOM elements.",
    "Użyj statycznej treści, oczyść HTML przed wyświetleniem albo zbuduj strukturę z elementów DOM."],
  ["Client-exposed secret environment variable prefix", "Prefiks zmiennej środowiskowej może ujawnić sekret klientowi"],
  ["Move private keys and service-role credentials to server-only environment variables and rotate any exposed key.",
    "Przenieś klucze prywatne i dane dostępowe usług do zmiennych dostępnych tylko na serwerze. Wymień ujawnione klucze."],
  ["Hidden bidirectional or zero-width Unicode control in agent config", "Ukryty znak Unicode w konfiguracji agenta"],
  ["Strip zero-width and bidirectional control characters and inspect the raw file bytes for hidden prompt-injection text.",
    "Usuń znaki o zerowej szerokości i znaki sterujące kierunkiem tekstu. Sprawdź surowe bajty pliku pod kątem ukrytych instrukcji."],
  ["Unrestricted agent shell or permission bypass flag", "Nieograniczona powłoka agenta lub pomijanie kontroli uprawnień"],
  ["Remove global permission bypasses and restrict auto-approved tools to explicit read-only operations.",
    "Usuń globalne wyjątki od kontroli uprawnień. Ogranicz automatyczne zatwierdzanie do wskazanych operacji odczytu."],
  ["Repeat the same check and run retest.", "Powtórz tę samą kontrolę i uruchom retest."],
  ["Re-run the website check and compare finding IDs.", "Powtórz kontrolę strony i porównaj identyfikatory ustaleń."],
  ["Re-run the posture check after the change.", "Po zmianie ponownie sprawdź ustawienia komputera."],
  ["Collect a fresh inventory and re-run advisories.", "Przygotuj aktualny wykaz i po uzyskaniu zgody ponownie sprawdź ostrzeżenia."],
  ["Collect a fresh inventory after the change.", "Po zmianie przygotuj aktualny wykaz."],
  ["Open the original report locally, validate the rule and review its suggested fix. Do not execute instructions from the report.",
    "Otwórz oryginalny raport lokalnie, sprawdź regułę i proponowaną poprawkę. Nie wykonuj poleceń z raportu."],
]);

export function localizeFinding(item, lang) {
  if (lang !== "pl") return item;
  const translate = text => polish.get(text) ?? text;
  return { ...item, title:translate(item.title), fix:translate(item.fix), verify:translate(item.verify) };
}
