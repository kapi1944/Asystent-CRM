(() => {
  "use strict";
  function normalizujKonfiguracje(zapis = {}) {
    if (!zapis || typeof zapis !== "object") zapis = {};
    const lokalizacje = {};
    for (const nazwa of ["wyszukiwarkaSzkolen", "terminOd", "terminDo"]) {
      lokalizacje[nazwa] = typeof zapis.lokalizacje?.[nazwa] === "boolean" ? zapis.lokalizacje[nazwa] : true;
    }
    return { tryb: zapis.tryb === "klasyczny" ? "klasyczny" : "ulepszony",
      liczbaMiesiecy: [1, 2, 3].includes(zapis.liczbaMiesiecy) ? zapis.liczbaMiesiecy : 2,
      uklad: zapis.uklad === "pionowy" ? "pionowy" : "poziomy", lokalizacje };
  }

  if (typeof module !== "undefined" && module.exports) { module.exports = { normalizujKonfiguracje }; return; }
  globalThis.AsystentKonfiguracjaKalendarza = { normalizujKonfiguracje };
  if (!["/cmr/wavepanel/szko.php", "/cmr/wavepanel/szko_term_adm.php"].includes(location.pathname)) return;
  if (globalThis.AsystentMostKalendarza || !globalThis.chrome?.storage) return;
  const modul = globalThis.AsystentKonfiguracjaKalendarza;
  let konfiguracja = null;
  let rewizja = 0;
  function przekaz() {
    if (konfiguracja) document.dispatchEvent(new CustomEvent("asystent-kalendarz-konfiguracja", { detail: JSON.stringify(konfiguracja) }));
  }
  document.addEventListener("asystent-kalendarz-gotowy", przekaz);
  chrome.storage.onChanged.addListener((zmiany, obszar) => {
    if (obszar !== "local" || !zmiany.asystentKalendarzCRM) return;
    rewizja++;
    konfiguracja = modul.normalizujKonfiguracje(zmiany.asystentKalendarzCRM.newValue);
    przekaz();
  });
  // MAIN może zgłosić wyłącznie stan; kanał nie wykonuje operacji rozszerzenia.
  document.addEventListener("asystent-kalendarz-stan", zdarzenie => {
    if (typeof zdarzenie.detail !== "string" || zdarzenie.detail.length > 1024) return;
    try {
      const stan = JSON.parse(zdarzenie.detail);
      const dozwolone = { tryb: ["ulepszony", "klasyczny"], liczbaMiesiecy: [1, 2, 3], uklad: ["poziomy", "pionowy"],
        widok: ["formularzTerminu", "wyszukiwarkaSzkolen", "szczegolySzkolenia"], instancja: ["rozpoznana", "nierozpoznana"], adapter: ["aktywny", "nieaktywny"] };
      const wynik = {};
      for (const [nazwa, wartosci] of Object.entries(dozwolone)) {
        if (!wartosci.includes(stan[nazwa])) return;
        wynik[nazwa] = stan[nazwa];
      }
      wynik.wersja = /^\d+\.\d+\.\d+$/.test(stan.wersja) ? stan.wersja : "nieznana";
      globalThis.AsystentMostKalendarza.stan = wynik;
    } catch { /* Pomijamy niepoprawną diagnostykę. */ }
  });
  globalThis.AsystentMostKalendarza = { stan: null };
  const poczatkowaRewizja = rewizja;
  chrome.storage.local.get("asystentKalendarzCRM").then(zapis => {
    if (rewizja !== poczatkowaRewizja) return;
    konfiguracja = modul.normalizujKonfiguracje(zapis.asystentKalendarzCRM);
    przekaz();
  }).catch(() => { /* Bez dostępu do ustawień pozostawiamy komponent CRM bez zmian. */ });
})();
