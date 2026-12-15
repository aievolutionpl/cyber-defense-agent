import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { asset, github, type Locale } from "@/lib/config";

export function Policies({ locale }: { locale: Locale }) {
  const pl = locale === "pl";
  const sections = pl
    ? [
        [
          "Dla doświadczonych operatorów",
          "Skill pomaga prowadzić uporządkowany przegląd bezpieczeństwa. Nie nadaje certyfikacji eksperckiej i nie gwarantuje wykrycia podatności. Używaj go tylko, jeśli rozumiesz uprawnienia, sandbox i przepływ danych swojego hosta agenta. Zacznij od syntetycznego demo.",
        ],
        [
          "Twoja odpowiedzialność",
          "Analizuj wyłącznie zasoby, do których masz upoważnienie. Odpowiadasz za zakres, ujawniane dane i wdrażane zmiany. Sprawdzaj wyniki i poprawki. Oprogramowanie jest udostępnione „tak jak jest”, bez gwarancji, na licencji MIT, w granicach dopuszczonych prawem. Nie ogranicza to praw, których nie można prawnie wyłączyć.",
        ],
        [
          "Prywatność strony",
          "To statyczna prezentacja na fikcyjnych danych. Nie ma kont, uploadu kodu, płatności, analityki, reklam ani połączenia z modelem. Fonty, obrazy i film są hostowane razem ze stroną. Wybory demo są przechowywane tylko w pamięci strony i znikają po jej odświeżeniu.",
        ],
        [
          "Cookies i pamięć przeglądarki",
          "Aplikacja nie ustawia cookies i nie używa localStorage, sessionStorage, IndexedDB ani fingerprintingu. Język wynika z adresu URL. Preferencja ograniczenia ruchu pochodzi z przeglądarki lub systemu; pauza działa tylko w bieżącej stronie. Kopiowanie zapisuje wybrane polecenie w schowku po kliknięciu i nie odczytuje schowka. Ponieważ nie ma opcjonalnego śledzenia, nie pokazujemy pozornego banera zgody.",
        ],
        [
          "Hosting i zewnętrzne linki",
          "GitHub Pages otrzymuje zwykłe żądania HTTP, w tym adres IP i informacje przeglądarki. Infrastruktura hostingu oraz przeglądarka mogą utrzymywać logi lub cache zgodnie z własnymi zasadami. Nie kontrolujemy retencji GitHuba. Przejście do zewnętrznego linku wysyła żądanie do danego serwisu.",
        ],
        [
          "Lokalne narzędzia i dostawcy AI",
          "Narzędzie zapisuje wyniki lokalnie w katalogu .cda/. Pliki w .cda/plans/ zawierają etapy zadań powiązane z wersją raportu. Kopiowanie listy pomija nazwy i dowody. Odczyt listy programów, pytanie o podatności w OSV.dev i połączenie ze wskazaną stroną wymagają osobnych zgód. Do OSV.dev trafiają nazwy, wersje i ekosystemy pakietów. Jeśli włączysz rozmowę z modelem, wybrany dostawca otrzyma Twoje pytanie lub zatwierdzony skrót. Przed wysłaniem sprawdź treść, także pod kątem sekretów i prywatnych ścieżek.",
        ],
        [
          "Retencja i zgłoszenia",
          "Ty zarządzasz lokalnymi raportami. Cofnięcie zakresu nie usuwa danych. Po weryfikacji ścieżek usuń niepotrzebny stan .cda/ i tymczasową kopię demo. Nie publikuj prywatnych raportów ani sekretów w issues. Dla wrażliwych zgłoszeń stosuj SECURITY.md.",
        ],
        [
          "Przejrzystość i ograniczenia",
          "Kod i testy projektu są publiczne. Zakres przeglądu zależy od zatwierdzonych danych. W raporcie znajdziesz oddzielnie wyniki narzędzi, ocenę modelu i obszary, dla których zabrakło dowodów. Przed wdrożeniem poprawki zweryfikuj ustalenie w swoim projekcie.",
        ],
      ]
    : [
        [
          "For experienced operators",
          "This skill helps an AI coding agent follow a structured security review. It does not certify expertise or guarantee vulnerability detection. Use it only if you understand your host’s permissions, sandbox and data flow. Start with the synthetic demo.",
        ],
        [
          "Your responsibility",
          "Inspect only resources you own or are authorized to assess. You are responsible for scope, disclosed data and applied changes. Review findings and fixes. The software is provided as is, without warranty, under the MIT license to the extent permitted by law. This does not exclude rights that cannot legally be waived.",
        ],
        [
          "Website privacy",
          "This is a static presentation with synthetic data. There are no accounts, code uploads, payments, analytics, advertising or model connections. Fonts, images and video are served with the site. Demo choices exist in page memory and reset on reload.",
        ],
        [
          "Cookies and browser storage",
          "The application sets no cookies and uses no localStorage, sessionStorage, IndexedDB or fingerprinting. Language comes from the URL. Reduced-motion preferences come from your browser or OS; pause is held in page memory. Copy buttons write the selected command to your clipboard only when clicked and do not read it. With no optional tracking, we show this policy instead of a misleading consent banner.",
        ],
        [
          "Hosting and external links",
          "GitHub Pages receives ordinary HTTP requests, including IP address and browser information. Hosting infrastructure and your browser may retain logs or cached assets under their own policies. We do not control GitHub’s retention. Following an external link sends a request to that service.",
        ],
        [
          "Local tools and AI providers",
          "The tool stores results locally in .cda/. Files in .cda/plans/ contain task stages bound to a report version. Copying the list omits names and evidence. Listing installed software, looking up advisories in OSV.dev and contacting a website each require separate approval. OSV.dev receives package names, versions and ecosystems. If you enable a model conversation, your chosen provider receives your question or the summary you approve. Check the text for secrets and private paths before sharing.",
        ],
        [
          "Retention and reporting",
          "You control local retention. Revoking a scope does not delete existing reports. After verifying paths, remove unneeded .cda/ state and the demo’s temporary copy. Never publish private findings or secrets in issues. Follow SECURITY.md for sensitive reports.",
        ],
        [
          "Transparency and limits",
          "The source and tests are public. Review coverage depends on the data you approve. The report distinguishes tool evidence, model judgments and gaps in coverage. Verify each finding in your project before applying a fix.",
        ],
      ];
  return (
    <main className="policy-page section-shell">
      <a className="subtle-link" href={asset(pl ? "/" : "/en/")}>
        <ArrowLeft size={16} />
        {pl ? "Wróć do prezentacji" : "Back to the presentation"}
      </a>
      <header>
        <span className="eyebrow">CYBER DEFENSE AGENT</span>
        <h1>
          {pl
            ? "Prywatność i zasady użycia"
            : "Privacy and responsible use"}
        </h1>
        <p>
          {pl
            ? "Dowiedz się, co zostaje na Twoim komputerze, jakie dane możesz udostępnić i gdzie zgłosić problem."
            : "See what stays on your computer, what you can choose to share and where to report a problem."}
        </p>
      </header>
      <div className="policy-sections">
        {sections.map(([title, text], i) => (
          <section key={title}>
            <span className="mono">{String(i + 1).padStart(2, "0")}</span>
            <div>
              <h2>{title}</h2>
              <p>{text}</p>
            </div>
          </section>
        ))}
      </div>
      <nav aria-label={pl ? "Dokumentacja zasad" : "Policy references"}>
        <a href={github("/blob/main/PRIVACY.md")}>
          {pl ? "Prywatność i pliki cookie" : "Privacy & cookies"}
          <ArrowUpRight size={14} />
        </a>
        <a href={github("/blob/main/docs/RESPONSIBLE_USE.md")}>
          {pl ? "Zasady użycia" : "Responsible use"}
          <ArrowUpRight size={14} />
        </a>
        <a href={github("/blob/main/SECURITY.md")}>
          {pl ? "Zgłaszanie problemów" : "Security"}
          <ArrowUpRight size={14} />
        </a>
        <a href="https://docs.github.com/en/site-policy/privacy-policies/github-general-privacy-statement">
          {pl ? "Prywatność na GitHubie" : "GitHub privacy"}
          <ArrowUpRight size={14} />
        </a>
      </nav>
    </main>
  );
}
