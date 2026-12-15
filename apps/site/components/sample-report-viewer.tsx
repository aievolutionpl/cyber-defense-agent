"use client";

import { useState } from "react";
import { ArrowDown, FileText, Layers, ListChecks, RotateCcw } from "lucide-react";
import { type Locale } from "@/lib/config";
import { sampleReport } from "@/lib/sample-report";
import { HeroSignal } from "./hero-signal";

const examples = {
  pl: [
    ["Pilny", "Dostęp do zamówień", "Według oceny modelu tabela zamówień ma wyłączoną kontrolę dostępu na poziomie wierszy. Najpierw zweryfikuj, kto może odczytać dane klientów."],
    ["Wysoki", "Aktualizacja biblioteki", "Wykaz zależności zawiera wersję lodash objętą ostrzeżeniem. Raport wskazuje aktualizację i sposób ponownego sprawdzenia wersji."],
    ["Średni", "Ustawienia ciasteczka sesji", "W odpowiedzi strony brakuje dwóch atrybutów ciasteczka sesji. Raport podaje, które ustawienia uzupełnić i jak sprawdzić zmianę."],
    ["Niski", "Kontakt do zgłaszania problemów", "W przykładowym sklepie brakuje pliku security.txt. Opublikowanie kontaktu ułatwi zgłoszenie problemu właściwej osobie."],
  ],
  en: [
    ["Urgent", "Access to customer orders", "The model review flags disabled row-level access controls on the orders table. First, verify who can read customer records."],
    ["High", "A library needs updating", "The inventory lists a version of lodash covered by an advisory. The report identifies the update and how to check the installed version again."],
    ["Medium", "Session cookie settings", "Two attributes are missing from the site's session cookie. The report lists the settings to add and how to verify the change."],
    ["Low", "A contact for security reports", "The sample store has no security.txt file. Publishing a contact helps people report an issue to the right person."],
  ],
};

const repairs = {
  pl: [
    "Przypisz do każdej roli wymagany zakres zamówień. Przetestuj zmiany zasad dostępu w środowisku testowym.",
    "Sprawdź zalecaną wersję w ostrzeżeniu. Zaktualizuj zależność oraz plik blokady wersji i uruchom testy zgodności.",
    "Ustal, które atrybuty są wymagane. Uzupełnij ustawienia ciasteczka w konfiguracji sesji.",
    "Uzgodnij adres kontaktowy z opiekunem strony i opublikuj go wraz z datą ważności w pliku security.txt.",
  ],
  en: [
    "Define the orders each role should access. Test the updated access rules in a staging environment.",
    "Check the version recommended in the advisory. Update the dependency and lockfile, then run compatibility tests.",
    "Identify the required attributes and set them in the session cookie configuration.",
    "Agree on a contact address with the site owner and publish it with an expiry date in security.txt.",
  ],
};

const verification = {
  pl: [
    "Po sprawdzeniu zasad dostępu powtórz testy uprawnień dla każdej roli na danych testowych.",
    "Po aktualizacji odśwież wykaz zależności i porównaj wersję lodash z ostrzeżeniem.",
    "Po zmianie konfiguracji ponownie sprawdź atrybuty ciasteczka w odpowiedzi strony.",
    "Po publikacji sprawdź, czy plik security.txt zawiera aktualny kontakt i datę ważności.",
  ],
  en: [
    "After reviewing access rules, repeat the permission tests for each role with test data.",
    "After the update, refresh the dependency inventory and check the lodash version against the advisory.",
    "After the configuration change, check the cookie attributes in a fresh response.",
    "After publishing security.txt, verify the contact details and expiry date.",
  ],
};

function PriorityRing({ selected, locale }: { selected: number; locale: Locale }) {
  return (
    <div className="sheet-ring" role="img" aria-label={sampleReport.open + (locale === "pl" ? " otwartych ustaleń" : " open findings")}>
      <svg viewBox="0 0 124 124">
        <circle cx="62" cy="62" r="59" strokeDasharray="1 3" stroke="#516781" />
        {sampleReport.priorities.map(({ priority, count }, index, all) => {
          const start = all.slice(0,index).reduce((sum, item) => sum + item.count, 0);
          return <circle key={priority} data-priority={priority} cx="62" cy="62" r="48" pathLength={100}
            strokeDasharray={`${100*count/sampleReport.open - 1.4} 100`} strokeDashoffset={-100*start/sampleReport.open}
            className={index === selected ? "is-selected" : undefined} />;
        })}
      </svg>
      <strong>{sampleReport.open}<span>{locale === "pl" ? "otwarte" : "open"}</span></strong>
    </div>
  );
}

export function SampleReportViewer({ locale }: { locale: Locale }) {
  const pl = locale === "pl";
  const [simulation, setSimulation] = useState(false);
  const [selected, setSelected] = useState(1);
  const [progress, setProgress] = useState(() => sampleReport.priorities.map(() => 0));
  const stages = pl ? ["Do zrobienia", "W toku", "Do retestu"] : ["To do", "In progress", "Ready for retest"];
  const ready = progress.filter(stage => stage === 2).length;
  const items = examples[locale];
  const [level, title, description] = items[selected];
  const steps = [description, repairs[locale][selected], verification[locale][selected]];

  return (
    <div className="sample-viewer">
      <div className="preview-switch" role="group" aria-label={pl ? "Widok przykładu" : "Example view"}>
        <button type="button" aria-pressed={!simulation} onClick={() => setSimulation(false)}>
          <FileText size={16} aria-hidden="true" />{pl ? "Podgląd raportu" : "Report preview"}
        </button>
        <button type="button" aria-pressed={simulation} onClick={() => setSimulation(true)}>
          <Layers size={16} aria-hidden="true" />{pl ? "Przebieg przeglądu" : "Review walkthrough"}
        </button>
      </div>
      {simulation ? <HeroSignal locale={locale} /> : (
        <article className="report-sheet">
          <header className="sheet-cover">
            <div className="sheet-cover-copy">
              <span>DEMO · {pl ? "sklep.example" : "shop.example"}</span>
              <h2>{pl ? "Przegląd sklepu" : "Storefront review"}</h2>
              <p>{pl ? "Wybierz priorytet i zmień etap przykładowego zadania." : "Choose a priority and change the stage of a sample task."}</p>
            </div>
            <PriorityRing selected={selected} locale={locale} />
          </header>
          <div className="sheet-content">
            <div className="sheet-priorities" role="group" aria-label={pl ? "Priorytet ustaleń" : "Finding priority"}>
              {sampleReport.priorities.map(({ priority, count }, index) => (
                <button key={priority} type="button" data-priority={priority} aria-pressed={selected === index}
                  aria-label={pl ? `${priority}, ${items[index][0]}, liczba ustaleń: ${count}` : `${priority}, ${items[index][0]}, findings: ${count}`}
                  onClick={() => setSelected(index)}>
                  <span>{priority}</span><strong>{count}</strong>
                </button>
              ))}
            </div>
            <div className="sheet-finding" data-priority={sampleReport.priorities[selected].priority} aria-live="polite" aria-atomic="true">
              <small>{sampleReport.priorities[selected].priority} · {level}</small>
              <h3>{title}</h3>
              <p key={selected + "-" + progress[selected]}>{steps[progress[selected]]}</p>
            </div>
            <div className="sheet-plan">
              <div className="sheet-plan-head">
                <ListChecks size={18} aria-hidden="true" />
                <b>{pl ? "Plan napraw" : "Repair plan"}</b>
                <button type="button" aria-label={pl ? "Zresetuj etapy" : "Reset stages"}
                  onClick={() => setProgress(progress.map(() => 0))} disabled={progress.every(stage => !stage)}>
                  <RotateCcw size={15} aria-hidden="true" />
                </button>
              </div>
              <div className="sheet-stages" role="group" aria-label={pl ? "Etap zadania" : "Task stage"}>
                {stages.map((label, index) => (
                  <button type="button" key={label} aria-pressed={progress[selected] === index}
                    onClick={() => setProgress(progress.map((stage, i) => i === selected ? index : stage))}>
                    {label}
                  </button>
                ))}
              </div>
              <p role="status">{pl
                ? `Do retestu · ${ready} z ${items.length} przykładów. Etap nie potwierdza naprawy.`
                : `Ready for retest · ${ready} of ${items.length} examples. Stages do not verify fixes.`}</p>
            </div>
            <footer><span>{pl ? "Dane fikcyjne" : "Fictional data"}</span>
              <a href="#report">{pl ? "Co zawiera pełny raport?" : "Inside the full report"}<ArrowDown size={15} aria-hidden="true" /></a>
            </footer>
          </div>
        </article>
      )}
    </div>
  );
}
