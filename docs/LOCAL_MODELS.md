# Local models / Modele lokalne

## Polski

Cyber Defense Agent obsługuje model uruchomiony na komputerze użytkownika. Nie wymaga do tego subskrypcji AI ani klucza API, o ile serwer lokalny nie wymaga własnego uwierzytelniania.

| Konektor | Domyślny port | Protokół |
|---|---|---|
| Ollama | 11434 | /api/tags, /api/chat |
| Własny model lokalny | 1234 | /v1/models, /v1/chat/completions |

1. Zainstaluj zaufany silnik inferencji (np. Ollama, LM Studio albo llama.cpp) i pobierz zgodny model. Pakiet portable nie zawiera wag ani silnika.
2. Uruchom serwer na 127.0.0.1. W przypadku LM Studio uruchom lokalny serwer z zakładki Developer. W przypadku llama.cpp użyj portu skonfigurowanego w swoim serwerze.
3. Uruchom Cyber Defense i wybierz **Połączenia AI → Ollama** lub **LM Studio / llama.cpp**.
4. Podaj port, kliknij **Pobierz modele** i wybierz identyfikator. Możesz wpisać identyfikator ręcznie.
5. Zatwierdź wiadomość testową i kliknij **Sprawdź połączenie**. Po udanej próbie kliknij **Zapisz jako domyślny**.
6. Kliknij **Przejdź do agenta**. Każde przesłanie danych do modelu nadal wymaga zgody.

Połączenia modelowe są bezpośrednie, wyłącznie z IPv4 loopback, z ustalonymi ścieżkami API i bez przekierowań. Brak odpowiedzi nie powoduje automatycznego przejścia na model chmurowy. Serwer lokalny może jednak samodzielnie przekazywać dane dalej. Używaj wyłącznie zweryfikowanej konfiguracji offline; oznaczone modele cloud Ollama są filtrowane, ale nie jest to gwarancja izolacji. Audyty korzystające z zewnętrznych baz podatności nadal wymagają odrębnej zgody. Własne serwery wymagające klucza, zdalne adresy, LAN i HTTPS nie są obsługiwane w tym konektorze.

## English

Install a trusted inference engine such as Ollama, LM Studio or llama.cpp, and obtain your own model weights. Start a local server bound to 127.0.0.1. Open **AI connections**, choose Ollama (11434) or Local OpenAI-compatible server (1234 by default), enter the actual port, discover models or enter the model ID manually, explicitly approve a connection test and save as default. Then use the existing advisory-only AI analyst.

The connector uses direct numeric loopback HTTP sockets and fixed API paths, refuses redirects and never automatically falls back to cloud services. Local servers can nevertheless proxy requests upstream, so verify that your chosen model runs offline. Known cloud-labelled Ollama models are filtered, not comprehensively attested. External vulnerability lookups are separate and still require consent. Servers requiring an API key, LAN addresses and remote HTTPS endpoints are not supported in this connector. The portable distribution bundles neither inference engines nor model weights.

References: [Ollama](https://ollama.com/), [LM Studio API](https://lmstudio.ai/docs/developer/openai-compat), [llama.cpp server](https://github.com/ggml-org/llama.cpp/tree/master/tools/server).
