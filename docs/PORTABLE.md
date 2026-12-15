# Portable edition / Wersja portable

## Polski

1. Pobierz archiwum dla swojego systemu i architektury z udanego workflow **Portable packages**. Artefakty GitHub Actions mogą wymagać zalogowania i mają ograniczony czas dostępności.
2. Sprawdź SHA-256 archiwum z dołączonym plikiem kontrolnym. Pobieraj wyłącznie z oficjalnego repozytorium.
3. Rozpakuj do własnego zapisywalnego katalogu. Windows: uruchom Start-Cyber-Defense.cmd. macOS/Linux: Start-Cyber-Defense.command lub sh Start-Cyber-Defense.command. Pakiet zawiera Node.js 22 i jego licencję; nie wymaga instalacji npm. Wersja źródłowa launchera wymaga Node.js 22+.
4. Przeglądarka otworzy lokalny Command Center. Możesz od razu wybrać **Otwórz demo → Uruchom demo**. Po powrocie włącz **Pokaż demo**. Ctrl+C w terminalu zatrzymuje serwer.
5. Opcjonalnie w **Konfiguracji AI** wybierz Codex lub Claude Code (wymaga zainstalowanego i zalogowanego CLI), Gemini API (klucz z Google AI Studio), OpenRouter, Anthropic, OpenAI, Ollama lub własny model lokalny. Zapisz wybór. Osobno zatwierdzony test połączenia wysyła krótką wiadomość bez raportów i może generować koszt. Analizę raportu zlecasz jednemu dostawcy na raz.
6. Dane pozostają w .cda/ w katalogu programu. Klucz API jest opcjonalnie zapisywany w pliku poświadczeń użytkownika poza katalogiem programu, nie w systemowym sejfie. Możesz używać zmiennej środowiskowej zamiast zapisu. Nie kopiuj .cda/ ani kluczy do publicznych archiwów.

Program nie instaluje agentów automatycznie i nie przechodzi za Ciebie logowania OAuth. Gemini działa przez API, a nie przez sesję Gemini CLI lub subskrypcję konsumencką. Nie jest to podpisany instalator .exe/.dmg; to aplikacja lokalna otwierana w przeglądarce. Na macOS mogą obowiązywać ograniczenia Gatekeepera; nie omijaj ich w przypadku niezweryfikowanego pakietu.

## English

Download the archive for your OS and architecture from a successful Portable packages workflow, verify its SHA-256 checksum and extract it to a writable private directory. Launch Start-Cyber-Defense.cmd on Windows or Start-Cyber-Defense.command on macOS/Linux (alternatively sh Start-Cyber-Defense.command). The bundle includes Node.js 22 and its licence. The source launcher requires Node.js 22+.

The launcher opens Command Center. Choose **Open demo → Run demo** and turn on **Include demo** when you return. Select an optional provider in **AI setup**. Codex and Claude Code require their own installed and authenticated CLI; Gemini uses the official Google API and a key. Other existing providers are supported. Select and save a provider, then explicitly consent to a connection test; no report is attached. Tests may incur charges. One provider is selected at a time. The demo does not require AI.

Local reports remain in .cda/. Optional API keys are stored in a separate user-level credentials file, not an OS keychain; environment variables are an alternative. Stop the server with Ctrl+C. Do not expose the server to the Internet.

CI creates platform-specific preview archives, not signed native installers or an automatic public release. GitHub Actions artifacts may require sign-in and expire. No automatic installation or OAuth sign-in of external agents is performed.

Developer build: run python scripts/package-portable.py in a clean Git checkout with Python 3.12+ and an official Node.js 22+ distribution (including its LICENSE). Packaging includes only selected tracked paths from HEAD and smoke-tests the bundled CLI and synthetic demo.

## Local model connectors / Konektory lokalne

Ollama and a custom OpenAI-compatible local HTTP server are supported through the setup page. Model discovery and port configuration are available; see [LOCAL_MODELS.md](LOCAL_MODELS.md). The portable bundle does not include inference engines or model weights. / Pakiet portable nie zawiera silnika inferencji ani wag modeli.
