import { ArrowRight, ArrowUpRight, ChevronDown, GitBranch, LockKeyhole, Sparkles, Terminal } from "lucide-react";
import Image from "next/image";
import historyPreview from "../../../docs/assets/audit-history-pl.jpg";
import { Navigation } from "./navigation";
import { Installation } from "./installation";
import { AgentBuildScroll } from "./motion-system";
import { SampleReportViewer } from "./sample-report-viewer";
import { samplePdf } from "@/lib/sample-report";
import { HostWorkflows } from "./host-workflows";
import { Missions } from "./missions";
import { ConsentLadder } from "./skill-story";
import { ExpertEffects } from "./expert-effects";
import { ScanTheater } from "./scan-theater";
import { ReportShowcase } from "./report-showcase";
import { ModelConnect } from "./model-connect";
import { GitHubLink, Mark } from "./ui";
import { asset, github, GITHUB_OWNER, type Locale } from "@/lib/config";

export function Landing({ locale }: { locale: Locale }) {
  const pl = locale === "pl";
  const start = pl ? "Zobacz na GitHubie" : "Start on GitHub";
  const faq = pl ? [
    ["Co jest programem, a co skillem?", "Skill prowadzi rozmowę i analizę w Twoim agencie AI. Lokalny CLI zbiera wybrane dowody i buduje raporty. Ta strona prezentuje możliwości i pomaga przygotować brief; nie skanuje komputera ani nie przyjmuje plików."],
    ["Co naprawdę zostaje sprawdzone?", "Zakres zależy od zatwierdzonej misji. CLI ma osiem lokalnych reguł, odczyt zależności, import raportów i pasywną kontrolę strony. Logika aplikacji, bazy danych oraz konfiguracja agentów wymagają przeglądu eksperckiego. Raport rozdziela dowody, ocenę modelu i brak danych."],
    ["Co dostaję po przeglądzie?", "Lokalny raport HTML: najważniejsze ustalenia, ich znaczenie, dowody, plan naprawy i sposób weryfikacji. PDF powstaje po zgodzie na uruchomienie lokalnej przeglądarki lub przez Drukuj → Zapisz jako PDF. Panel pokazuje postęp i historię."],
    ["Co opuszcza mój komputer?", "CLI zbiera dowody bez wywoływania modelu. Odpytanie OSV wysyła nazwy, wersje i ekosystemy pakietów po osobnej zgodzie; kontrola WWW łączy się ze wskazaną stroną. Codex, Claude Code i inne hosty mogą przekazywać treść rozmowy swojemu dostawcy. Udostępniaj tylko niezbędny, sprawdzony materiał."],
    ["Czy agent naprawi problem sam?", "Przygotuje propozycję zmiany i sposób jej cofnięcia. Wdrożenie wymaga Twojej decyzji. Retest potwierdza tylko to, co da się ponownie sprawdzić w tym samym zakresie; zniknięcie alertu z importowanego raportu nie jest dowodem naprawy."],
    ["Ile to kosztuje?", "Kod projektu jest dostępny na licencji MIT. Lokalne CLI i syntetyczne demo wymagają Node.js 22+ oraz pobrania repozytorium, bez instalacji pakietów npm. Wybrany agent AI ma własne wymagania konta, limity i ewentualne opłaty."],
  ] : [
    ["Which part is the program, and which is the skill?", "The skill guides conversation and analysis in your AI agent. The local CLI collects selected evidence and builds reports. This website explains the capabilities and prepares a brief; it does not scan your computer or accept files."],
    ["What is actually checked?", "Coverage depends on the approved mission. The CLI provides eight local rules, dependency inventories, report imports and a passive website check. Application logic, databases and agent configurations need expert review. Reports distinguish evidence, model judgment and missing data."],
    ["What do I get after a review?", "A local HTML report with priorities, impact, evidence, a repair plan and verification steps. PDF export requires permission to start your local browser, or you can use Print → Save as PDF. The panel shows progress and run history."],
    ["What leaves my machine?", "The CLI collects evidence without calling a model. OSV lookup shares package names, versions and ecosystems with separate consent; website checks contact the named site. Codex, Claude Code and other hosts may send conversation content to their provider. Share only the minimum reviewed material."],
    ["Will the agent fix issues automatically?", "It prepares a proposed change and rollback. Applying it requires your decision. Retesting confirms only what can be checked again in the same scope; an alert disappearing from an imported report is not proof of a fix."],
    ["What does it cost?", "The project is MIT licensed. The local CLI and synthetic demo need Node.js 22+ and a repository download, without npm package installation. Your chosen AI host has its own account requirements, limits and possible charges."],
  ];
  return (
    <>
      <a className="skip-link" href="#main">
        {pl ? "Przejdź do treści" : "Skip to content"}
      </a>
      <Navigation locale={locale} />
      <main id="main">
        <section className="hero evidence-hero" aria-labelledby="hero-title">
          <div className="hero-grid section-shell">
            <div
              className="hero-copy"
              data-agent-target="Builder"
              data-agent-label={pl ? "Budowanie systemu obrony" : "Building your defense"}
            >
              <div className="eyebrow hero-eyebrow">
                CYBER DEFENSE AGENT · OPEN SOURCE
              </div>
              <h1 id="hero-title">
                {pl ? "Lokalny audyt." : "Local review."}<br />
                <span>{pl ? "Jasny plan napraw." : "Clear repair plan."}</span>
              </h1>
              <p className="hero-description">
                {pl
                  ? "Sprawdź kod, komputer lub własną stronę. Wybierz, co naprawić najpierw, i sprawdź wynik po zmianie. Zacznij bez konta. Agenta AI możesz podłączyć później."
                  : "Review code, a computer or your own website. Pick what to fix first, then verify the change. Start without an account and connect an AI agent when you need one."}
              </p>
              <div className="hero-ctas">
                <a href="#install" className="button button-primary">{pl ? "Uruchom lokalnie" : "Run it locally"}<ArrowRight size={16} /></a>
                <a href={samplePdf(locale)} className="button button-secondary">{pl ? "Raport demo PDF" : "Sample PDF"}<ArrowUpRight size={17} /></a>
              </div>
              <a href="#agents" className="hero-host-link">{pl ? "Jak podłączyć agenta AI?" : "How can I connect an AI agent?"}<ChevronDown size={15} aria-hidden="true" /></a>
            </div>
            <div className="hero-product">
              <SampleReportViewer locale={locale} />
            </div>
          </div>
        </section>

        <section className="defense-intro section-shell" aria-labelledby="defense-intro-title">
          <div className="defense-intro-copy">
            <span className="eyebrow">CYBER DEFENSE / WORKFLOW</span>
            <h2 id="defense-intro-title">{pl ? "Co sprawdzić po zmianie?" : "How do I verify a fix?"}</h2>
            <p>{pl ? "W lokalnym demo zobaczysz bibliotekę lodash w wersji 4.17.20. Po zmianie na 4.17.21 retest potwierdza poprawkę w przykładowym pliku. Zobaczysz też, dlaczego przy niepełnych danych wynik pozostaje nierozstrzygnięty." : "The local demo starts with lodash 4.17.20. After a change to 4.17.21, the retest confirms the fix in the sample file. You’ll also see why an incomplete report leaves the result unresolved."}</p>
            <ol className="defense-steps">
              {(pl ? ["Otwórz demo", "Włącz Pokaż demo", "Wybierz Plan napraw", "Porównaj audyty"] : ["Open the demo", "Turn on Include demo", "Open Repair plan", "Compare reviews"]).map((step, index) => <li key={step}><span>{String(index + 1).padStart(2, "0")}</span>{step}</li>)}
            </ol>
            <a className="subtle-link" href="#install">{pl ? "Przejdź do pierwszego uruchomienia" : "Start your first review"}<ArrowRight size={15}/></a>
          </div>
          <div className="defense-visual">
            <a href={historyPreview.src} className="dashboard-shot">
              <Image src={historyPreview}
                alt={pl ? "Powiększ widok historii audytów w Command Center" : "Enlarge the audit history in Command Center (Polish interface)"} />
            </a>
            <p className="fine-print">{pl ? "Historia audytów w lokalnym panelu. Zrzut z przykładowymi danymi. Kliknij, aby powiększyć." : "Local audit history with sample data, shown in Polish. Select the screenshot to enlarge it."}</p>
          </div>
        </section>
        <HostWorkflows locale={locale} />
        <Missions locale={locale} />
        <ScanTheater locale={locale} />
        <ReportShowcase locale={locale} />
        <ConsentLadder locale={locale} />
        <ModelConnect locale={locale} />

        <section data-build-section className="install-section section-shell" id="install">
          <div className="install-intro">
            <span className="eyebrow">
              07 / {pl ? "SZYBKI START" : "QUICK START"}
            </span>
            <h2>
              {pl ? (
                <>
                  Uruchom lokalnie.
                  <br />
                  <span className="gradient-text">Zobacz pierwszy raport.</span>
                </>
              ) : (
                <>
                  Run it locally.
                  <br />
                  <span className="gradient-text">Start with a report.</span>
                </>
              )}
            </h2>
            <p>
              {pl
                ? "Potrzebujesz Git i Node.js 22 lub nowszego. Skopiuj polecenia do terminala. Demo i lokalny panel działają bez instalacji pakietów npm i bez klucza API."
                : "You need Git and Node.js 22 or newer. Copy the commands into a terminal. The demo and local dashboard run without npm packages or an API key."}
            </p>
            <div className="install-principle">
              <LockKeyhole size={20} />
              <div>
                <strong>
                  {pl ? "Wiesz, gdzie trafiają dane." : "Know where your data goes."}
                </strong>
                <p>
                  {pl
                    ? "CLI zbiera dowody lokalnie. Sprawdzanie podatności, pasywna kontrola strony i opcjonalne wysłanie skrótu do modelu wymagają osobnych zgód."
                    : "The CLI collects evidence locally. Advisory lookups, passive website checks, and optionally sending a brief to a model each require consent."}
                </p>
              </div>
            </div>
            <a
              className="subtle-link"
              href={github("/blob/main/docs/THREAT_MODEL.md")}
            >
              {pl ? "Architektura i model zagrożeń" : "Architecture & threat model"}
              <ArrowUpRight size={15} />
            </a>
          </div>
          <Installation locale={locale} />
        </section>

        <section className="faq-section section-shell" id="faq">
          <div>
            <span className="eyebrow">08 / FAQ</span>
            <h2>
              {pl ? (
                <>
                  Krótkie odpowiedzi
                  <br />
                  <span className="gradient-text">przed startem.</span>
                </>
              ) : (
                <>
                  Quick answers
                  <br />
                  <span className="gradient-text">before you start.</span>
                </>
              )}
            </h2>
            <a className="subtle-link" href={github("/blob/main/SECURITY.md")}>
              {pl ? "Polityka bezpieczeństwa" : "Security policy"}
              <ArrowUpRight size={15} />
            </a>
          </div>
          <div className="faq-list">
            {faq.map(([q, a]) => (
              <details key={q}>
                <summary>
                  <span>{q}</span>
                  <ChevronDown size={18} />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>

        <section
          className="final-cta section-shell"
          data-agent-target="Verifier"
          data-agent-label={
            pl
              ? "Gotowe do Twojego pierwszego audytu"
              : "Ready for your first audit"
          }
        >
          <div className="final-mark">
            <Mark />
          </div>
          <span className="eyebrow">
            {pl
              ? "MIT · LOKALNE CLI · NODE.JS 22+"
              : "MIT · LOCAL CLI · NODE.JS 22+"}
          </span>
          <h2>
            {pl ? (
              <>
                Zacznij od
                <br />
                <span>przykładu.</span>
              </>
            ) : (
              <>
                Start with
                <br />
                <span>an example.</span>
              </>
            )}
          </h2>
          <p>
            {pl
              ? "Zacznij od przykładowego raportu na syntetycznych danych. Potem wybierz obszar, który chcesz sprawdzić, i ustal z agentem pierwszy zakres."
              : "Start with a sample report built from synthetic data. Then choose an area to review and agree the first scope with your agent."}
          </p>
          <div className="final-cta-actions">
            <GitHubLink>{start}</GitHubLink>
            <a className="button button-secondary" href="#scan">
              {pl ? "Zobacz symulację" : "Watch simulation"}
              <ArrowRight size={15} />
            </a>
          </div>
          <div className="creator-credit-pill">
            <Sparkles size={14} aria-hidden="true" />
            <span>
              {pl ? "Stworzone i rozwijane przez " : "Created and maintained by "}
              <a href={GITHUB_OWNER} target="_blank" rel="noreferrer">
                AI Evolution Polska
              </a>
            </span>
          </div>
        </section>
      </main>
      <footer className="site-footer section-shell">
        <div className="footer-brand-group">
          <a href="#main" className="brand">
            <Mark small />
            <span>
              cyber<span className="brand-light">defense</span>
            </span>
          </a>
          <span className="footer-license">
            MIT · © 2026{" "}
            <a href={GITHUB_OWNER} className="footer-credit-link">
              AI Evolution Polska
            </a>
          </span>
        </div>
        <nav aria-label={pl ? "Linki w stopce" : "Footer links"}>
          <a href={GITHUB_OWNER}>
            AI Evolution Polska
            <ArrowUpRight size={13} />
          </a>
          <a href={asset(pl ? "/policies/" : "/en/policies/")}>
            {pl ? "Prywatność i zasady" : "Privacy & policies"}
          </a>
          <a href={github()}>
            GitHub
            <GitBranch size={13} />
          </a>
          <a href={github("/blob/main/SECURITY.md")}>
            {pl ? "Bezpieczeństwo" : "Security"}
          </a>
          <a href={github("/blob/main/skills/agent-build-scroll/SKILL.md")}>
            {pl ? "Skill animacji" : "Motion skill"}
            <Terminal size={13} />
          </a>
        </nav>
      </footer>
      <AgentBuildScroll locale={locale} />
      <ExpertEffects />
    </>
  );
}
