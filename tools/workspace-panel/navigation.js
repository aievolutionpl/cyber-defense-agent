import { icon } from "./center-icons.js";

const lang = document.documentElement.lang;
const t = (pl,en) => lang === "pl" ? pl : en;
const $ = id => document.getElementById(id);
export const navigationLabels = {
  skip:t("Przejdź do treści","Skip to content"), monitoring:t("Centrum","Workspace"), tools:t("Narzędzia","Tools"),
  overview:t("Przegląd","Overview"), assets:t("Raporty","Reports"), radar:"Threat Radar", patches:t("Aktualizacje","Updates"),
  agents:t("Agenci AI","AI agents"), projects:t("Projekty","Projects"), findings:t("Ustalenia","Findings"),
  setup:t("Połączenia AI","AI connections"), demo:t("Otwórz demo","Open demo"), local:t("Tryb lokalny","Local mode"),
  plan:t("Plan napraw","Repair plan"),
  timeline:t("Historia audytów","Audit history"),
};
$("menu").title = t("Menu nawigacji","Navigation menu");
$("menu").setAttribute("aria-label", $("menu").title);
export function menu(open) {
  $("menu").setAttribute("aria-expanded", String(open));
  $("navigation").classList.toggle("expanded",open);
}
$("menu").onclick = () => menu($("menu").getAttribute("aria-expanded") !== "true");
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && $("navigation").classList.contains("expanded")) { menu(false); $("menu").focus(); }
});

// Guided project workflows have their own view controller and share this rail.
if (document.body.classList.contains("project-shell")) {
  for (const node of document.querySelectorAll(".rail [data-label]")) node.textContent = navigationLabels[node.dataset.label];
  for (const node of document.querySelectorAll(".rail [data-icon]")) node.prepend(icon(node.dataset.icon));
  for (const button of $("navigation").querySelectorAll("button")) {
    button.removeAttribute("aria-current");
    button.onclick = () => location.assign("/command-center?lang="+lang+"#"+(button.dataset.route || "findings"));
  }
  $("navigation").querySelector('[data-label="projects"]').setAttribute("aria-current","page");
}
