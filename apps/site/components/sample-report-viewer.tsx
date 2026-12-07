"use client";

import Image from "next/image";
import { useState } from "react";
import { ArrowDown, FileText, Layers } from "lucide-react";
import { asset, type Locale } from "@/lib/config";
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

export function SampleReportViewer({ locale }: { locale: Locale }) {
  const pl = locale === "pl";
  const [simulation, setSimulation] = useState(false);
  const [selected, setSelected] = useState(0);
  const items = examples[locale];
  const [level, title, description] = items[selected];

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
            <Image src={asset("/assets/defense-core.webp")} alt="" width={1600} height={800} loading="eager" />
            <div className="sheet-cover-copy">
              <span>{pl ? "Raport przykładowy" : "Sample report"}</span>
              <h2>{pl ? "Przegląd sklepu" : "Storefront review"}</h2>
              <p>{pl ? "sklep.example" : "shop.example"}</p>
            </div>
          </header>
          <div className="sheet-content">
            <div className="sheet-summary"><strong>{sampleReport.open}</strong>
              <div><b>{pl ? "otwartych ustaleń" : "open findings"}</b>
                <p>{pl ? "Wybierz priorytet, żeby zobaczyć przykład." : "Select a priority to explore one finding."}</p>
              </div>
            </div>
            <div className="sheet-priorities" role="group" aria-label={pl ? "Priorytet ustaleń" : "Finding priority"}>
              {sampleReport.priorities.map(({ priority, count }, index) => (
                <button key={priority} type="button" data-priority={priority} aria-pressed={selected === index}
                  aria-label={pl ? `${priority}, ${items[index][0]}, liczba ustaleń: ${count}` : `${priority}, ${items[index][0]}, findings: ${count}`}
                  onClick={() => setSelected(index)}>
                  <span>{priority}</span><strong>{count}</strong>
                </button>
              ))}
            </div>
            <div className="sheet-finding" aria-live="polite" aria-atomic="true">
              <small>{sampleReport.priorities[selected].priority} · {level}</small>
              <h3>{title}</h3><p>{description}</p>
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
