(() => {
  "use strict";
  // Asystent nie ingeruje w daty filtrów ani formularzy innych modułów CRM.
  if (location.pathname !== "/cmr/wavepanel/szko_term_adm.php" &&
      !(location.pathname === "/cmr/wavepanel/szko.php" && new URLSearchParams(location.search).has("show"))) return;
  if (globalThis.AsystentKalendarzCRM) return;

  function znajdzTerminy() {
    // Potwierdzone w DOM szko_term_adm.php; oba wiersze CRM mają etykietę „Termin od”.
    if (location.pathname !== "/cmr/wavepanel/szko_term_adm.php") return null;
    const polaOd = document.querySelectorAll('#forma #picker1 input#adm_czas[name="params[czas1]"][type="text"]');
    const polaDo = document.querySelectorAll('#forma #picker2 input#adm_czas1[name="params[czas2]"][type="text"]');
    if (polaOd.length !== 1 || polaDo.length !== 1 || polaOd[0].form !== polaDo[0].form) return null;
    return { poleOd: polaOd[0], poleDo: polaDo[0] };
  }

  function podlaczIstniejace() {
    const jquery = globalThis.jQuery;
    if (!jquery?.datepicker) return;
    // To klasa komponentu, a nie domniemany selektor formularza terminów.
    document.querySelectorAll("input.hasDatepicker").forEach(pole => {
      globalThis.AsystentKalendarz.podlaczKalendarz(jquery, pole);
    });
    const terminy = znajdzTerminy();
    if (!terminy) return;
    // CRM tworzy instancje dopiero przy focusie; Termin od może jeszcze nie mieć instancji.
    globalThis.AsystentKalendarz.podlaczKalendarz(jquery, terminy.poleDo, terminy.poleOd);
  }

  function podlaczTerminy(poleOd, poleDo) {
    const jquery = globalThis.jQuery;
    if (!poleOd || !poleDo || poleOd === poleDo || poleOd.form !== poleDo.form ||
        !jquery?.data(poleOd, "datepicker") || !jquery.data(poleDo, "datepicker")) return false;
    globalThis.AsystentKalendarz.podlaczKalendarz(jquery, poleOd);
    globalThis.AsystentKalendarz.podlaczKalendarz(jquery, poleDo, poleOd);
    return true;
  }

  // Programowe focus/autofocus nie może uruchomić natywnego handlera focus datepickera.
  document.addEventListener("focus", zdarzenie => {
    const pole = zdarzenie.target;
    const jquery = globalThis.jQuery;
    const terminy = znajdzTerminy();
    if (jquery?.datepicker && terminy && (pole === terminy.poleOd || pole === terminy.poleDo)) {
      if (!jquery.data(pole, "datepicker")) {
        // Wywołaj leniwy inicjalizator term.js na wrapperze przed fazą target focusu inputa.
        // focusin nie focusuje pola; nie tworzymy własnej instancji ani nie pokazujemy popupu.
        jquery(pole.closest(pole === terminy.poleOd ? "#picker1" : "#picker2")).trigger("focusin");
      }
      podlaczIstniejace();
    }
    if (pole.matches?.("input.hasDatepicker") && globalThis.jQuery?.data(pole, "datepicker")) {
      podlaczIstniejace();
    }
  }, true);
  document.addEventListener("pointerdown", podlaczIstniejace, true);
  document.addEventListener("DOMContentLoaded", podlaczIstniejace);
  const obserwator = new MutationObserver(zmiany => {
    if (zmiany.some(zmiana => zmiana.type === "attributes" ? zmiana.target.matches?.("input.hasDatepicker") :
      [...zmiana.addedNodes].some(wezel => wezel.nodeType === 1 && (wezel.matches("input.hasDatepicker") || wezel.querySelector("input.hasDatepicker"))))) {
      podlaczIstniejace();
    }
  });
  obserwator.observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ["class"] });
  globalThis.AsystentKalendarzCRM = { podlaczIstniejace, podlaczTerminy };
  podlaczIstniejace();
})();
