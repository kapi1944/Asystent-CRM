(() => {
  "use strict";
  // MAIN zapewnia dostęp do rzeczywistej instancji jQuery i Chosen CRM.
  if (globalThis.asystentSzablonySemper) return;
  document.addEventListener("asystent-opcje-odswiez-wybor", zdarzenie => {
    const pole = zdarzenie.target;
    if (!(pole instanceof HTMLSelectElement) || !pole.matches(
      'select[name="params[stat_ku]"], select[name="params[vat_jed][]"], select[name="params[vat_st][]"]'
    ) || !pole.form?.matches('form#forma[method="post" i]') ||
        pole.form.querySelector('input[name="params[opc]"]')?.value !== "add" ||
        document.getElementById("page_name_ob")?.value !== "szko_term_os_adm") return;
    const biblioteka = globalThis.jQuery;
    if (!biblioteka?.fn?.chosen || !biblioteka(pole).data("chosen")) return;
    biblioteka(pole).trigger("chosen:updated").trigger("liszt:updated");
  });
  const definicje = [
    { nazwa: "params[szab1]", wartosc: "7" },
    { nazwa: "params[szab2]", wartosc: "13" }
  ];
  const cykle = new Map();
  let wlaczone;
  let podlaczonoZmiany = false;
  function odczytaj(formularz, nazwa) {
    const pola = formularz.querySelectorAll(`[name="${nazwa}"]`);
    return pola.length === 1 ? pola[0] : null;
  }
  function rozpoznaj(formularz) {
    const tryb = odczytaj(formularz, "params[opc]");
    const rekord = odczytaj(formularz, "params[iid]");
    const szkolenie = odczytaj(formularz, "params[id]");
    if (formularz.id !== "forma" || tryb?.type !== "hidden" || tryb.value !== "add" ||
      rekord?.type !== "hidden" || rekord.value !== "" || szkolenie?.type !== "hidden" || !szkolenie.value) return null;
    // Ten sam rekord po wymianie całego formularza pozostaje tym samym cyklem.
    const klucz = szkolenie.value;
    if (!cykle.has(klucz)) cykle.set(klucz, { zakonczony: false, zmienione: new Set() });
    return cykle.get(klucz);
  }
  function sprawdz() {
    const biblioteka = globalThis.jQuery;
    if (!podlaczonoZmiany && typeof biblioteka === "function") {
      biblioteka(document).on("change.asystentSemper", 'select[name="params[szab1]"], select[name="params[szab2]"]', zapamietajZmiane);
      podlaczonoZmiany = true;
    }
    if (wlaczone === undefined) return;
    for (const formularz of document.querySelectorAll("form#forma")) {
      const cykl = rozpoznaj(formularz);
      if (!cykl || cykl.zakonczony) continue;
      if (!wlaczone) { cykl.zakonczony = true; continue; }
      const pola = definicje.map(definicja => odczytaj(formularz, definicja.nazwa));
      if (typeof biblioteka !== "function" || pola.some((pole, indeks) =>
        pole?.tagName !== "SELECT" || pole.multiple || pole.disabled || !biblioteka(pole).data("chosen") ||
        ![...pole.options].some(opcja => opcja.value === definicje[indeks].wartosc && opcja.textContent.trim() === "semper" && !opcja.disabled))) continue;
      // Oznaczenie przed zdarzeniami chroni również przed wywołaniami rekurencyjnymi.
      cykl.zakonczony = true;
      pola.forEach((pole, indeks) => {
        if (cykl.zmienione.has(pole.name) || pole.value !== "0" || pole.options[pole.selectedIndex]?.textContent.trim() !== "Brak") return;
        pole.value = definicje[indeks].wartosc;
        biblioteka(pole).trigger("chosen:updated");
        pole.dispatchEvent(new Event("input", { bubbles: true }));
        pole.dispatchEvent(new Event("change", { bubbles: true }));
      });
    }
  }
  function zapamietajZmiane(zdarzenie) {
    const pole = zdarzenie.target;
    if (!definicje.some(definicja => definicja.nazwa === pole?.name) || !pole.form) return;
    rozpoznaj(pole.form)?.zmienione.add(pole.name);
  }
  document.addEventListener("input", zapamietajZmiane, true);
  document.addEventListener("change", zapamietajZmiane, true);
  document.addEventListener("asystent-crm-szablony-semper", zdarzenie => {
    if (typeof zdarzenie.detail !== "boolean") return;
    wlaczone = zdarzenie.detail;
    sprawdz();
  });
  const obserwator = new MutationObserver(sprawdz);
  obserwator.observe(document, { childList: true, subtree: true });
  globalThis.asystentSzablonySemper = { sprawdz };
  sprawdz();
})();
