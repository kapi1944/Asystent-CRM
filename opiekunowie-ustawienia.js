(() => {
  "use strict";
  function normalizujKonfiguracje(zapis) {
    const domyslne = { dawid: "Dawid Chyła", iza: "Izabela Czugała", kamila: "Kamila Zaremba", kasia: "Katarzyna Rohde-Buraczek" };
    const mapowanie = {};
    for (const klucz of ["dawid", "iza", "kamila", "kasia"]) {
      const wartosc = zapis?.mapowanie?.[klucz];
      mapowanie[klucz] = typeof wartosc === "string" ? wartosc.trim().slice(0, 160) : domyslne[klucz];
    }
    return { wlaczone: zapis?.wlaczone !== false, mapowanie };
  }
  if (typeof module !== "undefined" && module.exports) { module.exports = { normalizujKonfiguracje }; return; }
  globalThis.AsystentKonfiguracjaOpiekunow = { normalizujKonfiguracje };
  if (location.pathname !== "/cmr/wavepanel/szko.php" || globalThis.AsystentMostOpiekunow || !globalThis.chrome?.storage) return;
  globalThis.AsystentMostOpiekunow = true;
  let konfiguracja;
  let rewizja = 0;
  function przekaz() {
    if (konfiguracja) document.dispatchEvent(new CustomEvent("asystent-opiekunowie-konfiguracja", { detail: JSON.stringify(konfiguracja) }));
  }
  document.addEventListener("asystent-opiekunowie-gotowi", przekaz);
  chrome.storage.onChanged.addListener((zmiany, obszar) => {
    if (obszar !== "local" || !zmiany.asystentOpiekunowieCRM) return;
    rewizja++;
    konfiguracja = normalizujKonfiguracje(zmiany.asystentOpiekunowieCRM.newValue);
    przekaz();
  });
  const poczatkowaRewizja = rewizja;
  void chrome.storage.local.get("asystentOpiekunowieCRM").then(zapis => {
    if (rewizja !== poczatkowaRewizja) return;
    konfiguracja = normalizujKonfiguracje(zapis.asystentOpiekunowieCRM);
    przekaz();
  }).catch(() => { /* Bez ustawień nie zmieniamy formularza. */ });
})();
