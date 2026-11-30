(() => {
  "use strict";
  if (!["/cmr/wavepanel/szko_term_adm.php", "/cmr/wavepanel/szko.php"].includes(location.pathname)) return;
  if (globalThis.AsystentKalendarzCRM) return;
  const modul = globalThis.AsystentKalendarz;
  const { znajdzTerminy, rozpoznajNowyTermin } = globalThis.AsystentFormularzTerminu;
  let konfiguracja = null;
  let zakonczono = false;
  let zaplanowano = false;
  const aktywne = new Map();

  function sprawdzDateTerminu(zdarzenie) {
    const termin = rozpoznajNowyTermin();
    const jquery = globalThis.jQuery;
    if (!termin || zdarzenie.target !== termin.formularz || typeof zdarzenie.detail !== "string" ||
        zdarzenie.detail.length > 200 || !jquery?.datepicker) return;
    try {
      const iso = /^\d{4}-\d{2}-\d{2}$/;
      const zakres = iso.test(zdarzenie.detail) ? null : JSON.parse(zdarzenie.detail);
      if (zakres ? !["od", "do"].includes(zakres.pole) || !iso.test(zakres.data) || !iso.test(zakres.poczatek) ||
          !iso.test(zakres.koniec) || zakres.poczatek > zakres.koniec ||
          zakres.data !== (zakres.pole === "od" ? zakres.poczatek : zakres.koniec) : termin.poleOd.value) return;
      const pole = zakres?.pole === "do" ? termin.poleDo : termin.poleOd;
      const instancja = jquery.data(pole, "datepicker");
      if (instancja?.input?.[0] !== pole) return;
      const tekst = zakres?.data ?? zdarzenie.detail;
      const data = jquery.datepicker.parseDate("yy-mm-dd", tekst);
      if (!data || jquery.datepicker.formatDate("yy-mm-dd", data) !== tekst) return;
      const kalendarz = jquery(pole);
      const format = kalendarz.datepicker("option", "dateFormat");
      const adapter = jquery.data(pole, "asystentKalendarz");
      const reguly = adapter?.instancja === instancja ? adapter.regulyDaty : null;
      // Zapis przez istniejący adapter DOM nie może pomijać powiązanych pól ani callbacków wyboru.
      if (["altField", "onSelect"].some(opcja => kalendarz.datepicker("option", opcja)) ||
          ["beforeShow", "beforeShowDay"].some(opcja => reguly ? reguly[opcja] : kalendarz.datepicker("option", opcja))) return;
      for (const [opcja, kierunek] of [["minDate", -1], ["maxDate", 1]]) {
        const granica = reguly && opcja === "minDate" ? reguly.minDate : kalendarz.datepicker("option", opcja);
        if (granica == null) continue;
        const dzien = granica instanceof Date ? new Date(granica.getFullYear(), granica.getMonth(), granica.getDate())
          : jquery.datepicker.parseDate(format, granica, instancja.settings);
        if (!dzien || kierunek * (data - dzien) > 0) return;
      }
      if (!zakres && termin.poleDo.value) {
        const koniec = jquery.data(termin.poleDo, "datepicker");
        const formatKonca = koniec ? jquery(termin.poleDo).datepicker("option", "dateFormat") : format;
        const dataKonca = jquery.datepicker.parseDate(formatKonca, termin.poleDo.value, (koniec || instancja).settings);
        if (!dataKonca || dataKonca < data) return;
      }
      const wartosc = jquery.datepicker.formatDate(format, data, instancja.settings);
      termin.formularz.dispatchEvent(new CustomEvent("asystent-termin-format", { detail: wartosc }));
    } catch { /* Nierozpoznany format lub ograniczenie pozostawia datę do ręcznego wpisania. */ }
  }

  function odswiezWyborTerminu(zdarzenie) {
    const pole = zdarzenie.target;
    const jquery = globalThis.jQuery;
    if (pole.tagName !== "SELECT" || pole.form !== rozpoznajNowyTermin()?.formularz || !jquery?.fn?.chosen ||
        !jquery(pole).data("chosen")) return;
    jquery(pole).trigger("chosen:updated").trigger("liszt:updated");
  }

  function lokalizacjaPola(pole, terminy = znajdzTerminy()) {
    if (pole === terminy?.poleOd) return "terminOd";
    if (pole === terminy?.poleDo) return "terminDo";
    // W wyszukiwarce rozpoznajemy rzeczywisty komponent, bez zgadywania id/name.
    // Widok szczegółów show nie jest wyszukiwarką i nie dostaje tej lokalizacji.
    if (location.pathname === "/cmr/wavepanel/szko.php" && !new URLSearchParams(location.search).has("show")) return "wyszukiwarkaSzkolen";
    return null;
  }

  function czyWlaczone(nazwa) {
    return konfiguracja?.tryb === "ulepszony" && konfiguracja.lokalizacje[nazwa] === true;
  }

  function podlaczIstniejace() {
    if (zakonczono || !konfiguracja) return;
    const jquery = globalThis.jQuery;
    if (!jquery?.datepicker) return;
    for (const [pole, stan] of aktywne) {
      if (!pole.isConnected || !czyWlaczone(lokalizacjaPola(pole)) || jquery.data(pole, "datepicker") !== stan.instancja) {
        stan.odlacz();
        aktywne.delete(pole);
      }
    }
    const terminy = znajdzTerminy();
    document.querySelectorAll("input.hasDatepicker").forEach(pole => {
      if (!czyWlaczone(lokalizacjaPola(pole, terminy)) || !jquery.data(pole, "datepicker")) return;
      const stan = modul.podlaczKalendarz(jquery, pole, pole === terminy?.poleDo ? terminy.poleOd : null, konfiguracja);
      if (stan) aktywne.set(pole, stan);
    });
    opublikujDiagnostyke();
  }

  function podlaczTerminy(poleOd, poleDo) {
    const terminy = znajdzTerminy();
    if (poleOd !== terminy?.poleOd || poleDo !== terminy?.poleDo) return false;
    podlaczIstniejace();
    return aktywne.has(poleOd) && aktywne.has(poleDo);
  }

  function opublikujDiagnostyke() {
    const rozpoznane = [...document.querySelectorAll("input.hasDatepicker")].filter(pole => lokalizacjaPola(pole) && globalThis.jQuery?.data(pole, "datepicker")).length;
    document.dispatchEvent(new CustomEvent("asystent-kalendarz-stan", { detail: JSON.stringify({
      tryb: konfiguracja?.tryb, liczbaMiesiecy: konfiguracja?.liczbaMiesiecy, uklad: konfiguracja?.uklad,
      widok: location.pathname.endsWith("szko_term_adm.php") ? "formularzTerminu" : new URLSearchParams(location.search).has("show") ? "szczegolySzkolenia" : "wyszukiwarkaSzkolen",
      instancja: rozpoznane ? "rozpoznana" : "nierozpoznana", adapter: aktywne.size ? "aktywny" : "nieaktywny",
      wersja: String(globalThis.jQuery?.datepicker?.version || "nieznana")
    }) }));
  }

  function przyjmijKonfiguracje(zdarzenie) {
    if (typeof zdarzenie.detail !== "string" || zdarzenie.detail.length > 1024) return;
    try {
      const zapis = JSON.parse(zdarzenie.detail);
      if (!zapis || !["klasyczny", "ulepszony"].includes(zapis.tryb) || ![1, 2, 3].includes(zapis.liczbaMiesiecy) || !["poziomy", "pionowy"].includes(zapis.uklad)) return;
      if (!["wyszukiwarkaSzkolen", "terminOd", "terminDo"].every(nazwa => typeof zapis.lokalizacje?.[nazwa] === "boolean")) return;
      konfiguracja = { tryb: zapis.tryb, liczbaMiesiecy: zapis.liczbaMiesiecy, uklad: zapis.uklad,
        lokalizacje: { wyszukiwarkaSzkolen: zapis.lokalizacje.wyszukiwarkaSzkolen, terminOd: zapis.lokalizacje.terminOd, terminDo: zapis.lokalizacje.terminDo } };
      podlaczIstniejace();
      opublikujDiagnostyke();
    } catch { /* Niepoprawny komunikat nie zmienia konfiguracji. */ }
  }

  function obsluzFocus(zdarzenie) {
    const pole = zdarzenie.target;
    if (!czyWlaczone(lokalizacjaPola(pole))) return;
    const jquery = globalThis.jQuery;
    const terminy = znajdzTerminy();
    if (jquery?.datepicker && terminy && (pole === terminy.poleOd || pole === terminy.poleDo) && !jquery.data(pole, "datepicker")) {
      jquery(pole.closest(pole === terminy.poleOd ? "#picker1" : "#picker2")).trigger("focusin");
    }
    podlaczIstniejace();
  }

  function zaplanujPodlaczenie() {
    if (zaplanowano || zakonczono) return;
    zaplanowano = true;
    queueMicrotask(() => { zaplanowano = false; podlaczIstniejace(); });
  }
  const obserwator = new MutationObserver(zmiany => {
    if (zmiany.some(zmiana => zmiana.type === "attributes" ? zmiana.target.matches?.("input.hasDatepicker") :
      [...zmiana.addedNodes, ...zmiana.removedNodes].some(wezel => wezel.nodeType === 1 && (wezel.matches("input.hasDatepicker") || wezel.querySelector("input.hasDatepicker"))))) zaplanujPodlaczenie();
  });
  function uruchom() {
    zakonczono = false;
    document.addEventListener("asystent-kalendarz-konfiguracja", przyjmijKonfiguracje);
    document.addEventListener("asystent-termin-sprawdz-date", sprawdzDateTerminu);
    document.addEventListener("asystent-termin-odswiez-wybor", odswiezWyborTerminu);
    document.addEventListener("focus", obsluzFocus, true);
    document.addEventListener("pointerdown", podlaczIstniejace, true);
    document.addEventListener("DOMContentLoaded", podlaczIstniejace);
    obserwator.observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
    document.dispatchEvent(new Event("asystent-kalendarz-gotowy"));
    podlaczIstniejace();
  }
  function odlacz() {
    zakonczono = true;
    obserwator.disconnect();
    document.removeEventListener("asystent-kalendarz-konfiguracja", przyjmijKonfiguracje);
    document.removeEventListener("asystent-termin-sprawdz-date", sprawdzDateTerminu);
    document.removeEventListener("asystent-termin-odswiez-wybor", odswiezWyborTerminu);
    document.removeEventListener("focus", obsluzFocus, true);
    document.removeEventListener("pointerdown", podlaczIstniejace, true);
    document.removeEventListener("DOMContentLoaded", podlaczIstniejace);
    aktywne.forEach(stan => stan.odlacz());
    aktywne.clear();
    opublikujDiagnostyke();
  }
  globalThis.AsystentKalendarzCRM = { podlaczIstniejace, podlaczTerminy, odlacz, uruchom };
  uruchom();
})();
