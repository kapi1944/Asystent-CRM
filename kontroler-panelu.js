(() => {
  "use strict";
  const asystent = globalThis.AsystentCRM;
  if (!chrome.runtime?.onMessage || asystent.kontrolerPanelu) return;
  const widok = asystent.widokPanelu;
  const dokument = crypto.randomUUID();
  const klucze = new WeakMap();
  let elementy = new Map();
  let numer = 0;
  let sesja = null;
  let ostatniKontekst;
  const synchronizacjaSekcji = { ustawienia: 0 };
  const znaczniki = new Set(["DIV", "P", "H2", "H3", "SECTION", "DETAILS", "SUMMARY", "HEADER", "STRONG", "SPAN", "LABEL", "INPUT", "TEXTAREA", "SELECT", "OPTION", "BUTTON", "A", "UL", "LI", "TABLE", "THEAD", "TBODY", "TR", "TH", "TD", "PROGRESS"]);
  const atrybuty = /^(id|class|type|for|title|placeholder|rows|colspan|min|max|value|step|spellcheck|role|data-status-(kod|typ)|data-stan|aria-[a-z-]+)$/;
  function klucz(element) {
    if (element.tagName === "DETAILS" && (element.id || element.dataset.asystentSekcja)) return "sekcja:" + (element.id || element.dataset.asystentSekcja);
    if (element.tagName === "SUMMARY" && element.parentElement?.tagName === "DETAILS" &&
        element.parentElement.firstElementChild === element) return "naglowek:" + klucz(element.parentElement);
    if (element.dataset?.asystentKlucz) return "rekord:" + element.dataset.asystentKlucz;
    if (!klucze.has(element)) klucze.set(element, String(++numer));
    return klucze.get(element);
  }
  function pobierzKontekst() {
    const formularze = [...document.querySelectorAll("form#forma")].map(formularz => [klucz(formularz),
      [...formularz.querySelectorAll('input[type="hidden"]')].filter(pole => /^params\[(id|iid|opc)\]$/.test(pole.name)).map(pole => [pole.name, pole.value])]);
    return JSON.stringify([location.href, formularze]);
  }
  asystent.pobierzKontekstOperacji = pobierzKontekst;
  asystent.kontekstOperacjiAktualny = kontekst => kontekst === pobierzKontekst();
  function aktualizujKontekst() {
    const obecny = pobierzKontekst();
    if (ostatniKontekst !== undefined && obecny !== ostatniKontekst) {
      widok.odswiez(true);
      asystent.statusOperacji("CRM_CONTEXT_CHANGED", { kontekst: { operacja: "polaczenie" } }, "komunikacja");
    }
    ostatniKontekst = obecny;
    return { dokument, wersja: obecny };
  }
  asystent.sprawdzKontekstPanelu = () => {
    const poprzedni = ostatniKontekst;
    const kontekst = aktualizujKontekst();
    if (poprzedni !== undefined && poprzedni !== ostatniKontekst) throw new Error("Kontekst CRM zmienił się. Sprawdź termin i przygotuj operację ponownie.");
    return kontekst;
  };
  function opisz(wezel) {
    if (wezel.nodeType === Node.TEXT_NODE) return { tekst: wezel.textContent };
    if (wezel.nodeType !== Node.ELEMENT_NODE || !znaczniki.has(wezel.tagName)) return null;
    const identyfikator = klucz(wezel);
    elementy.set(identyfikator, wezel);
    return { klucz: identyfikator, znacznik: wezel.tagName.toLowerCase(),
      atrybuty: Object.fromEntries([...wezel.attributes].filter(atrybut => atrybuty.test(atrybut.name)).map(atrybut => [atrybut.name, atrybut.value])),
      ukryty: wezel.hidden, otwarty: wezel.open, nieaktywny: wezel.disabled, tylkoOdczyt: wezel.readOnly,
      wartosc: "value" in wezel ? wezel.value : undefined, zaznaczony: wezel.checked,
      zaznaczenie: wezel.id === "faktyczna" ? [wezel.selectionStart, wezel.selectionEnd] : undefined,
      dzieci: [...wezel.childNodes].map(opisz).filter(Boolean) };
  }
  function pobierzStan() {
    const kontekst = aktualizujKontekst();
    widok.przygotujMigawke();
    elementy = new Map();
    return { kontekst, trwa: widok.trwa(), techniczny: widok.stanTechniczny(), podsumowanie: widok.podsumowanie(), styl: widok.cien.querySelector("style").textContent,
      widok: opisz(widok.cien.getElementById("panel")) };
  }
  function wykonaj(polecenie) {
    if (document.visibilityState !== "visible") throw new Error("Karta CRM nie jest już aktywna. Polecenie zatrzymano.");
    const kontekst = aktualizujKontekst();
    if (polecenie.kontekst?.dokument !== kontekst.dokument || polecenie.kontekst?.wersja !== kontekst.wersja) throw new Error("Kontekst CRM zmienił się. Sprawdź bieżącą kartę i ponów analizę.");
    if (sesja !== polecenie.sesja) throw new Error("Ten widok utracił sterowanie kartą CRM.");
    const rodzaj = polecenie.zdarzenie;
    const element = rodzaj === "ustawStanSekcji" && typeof polecenie.klucz === "string" ?
      [...widok.cien.querySelectorAll("details")].find(sekcja => klucz(sekcja) === polecenie.klucz) : elementy.get(polecenie.klucz);
    if (!element?.isConnected || !widok.cien.contains(element) || element.readOnly) throw new Error("Kontrolka zmieniła się. Sprawdź odświeżony podgląd.");
    // Drugie kliknięcie może dotrzeć już po zablokowaniu przycisku przez pierwsze.
    if (element.disabled) return;
    if (element.closest("[hidden]")) throw new Error("Kontrolka jest nieaktywna.");
    if (rodzaj === "ustawStanSekcji") {
      if (typeof polecenie.otwarty !== "boolean" || element.tagName !== "DETAILS") throw new Error("Nieprawidłowy stan sekcji.");
      if (element.open !== polecenie.otwarty) {
        synchronizacjaSekcji.ustawienia++;
        synchronizacjaSekcji.ostatniaZmiana = { klucz: polecenie.klucz, zrodlo: "panelBoczny", poprzedni: element.open, otwarty: polecenie.otwarty, numer: polecenie.numer };
        element.open = polecenie.otwarty;
      }
      return;
    }
    if (!["input", "change", "click", "blur", "keydown", "paste"].includes(rodzaj)) throw new Error("Nieobsługiwane zdarzenie.");
    if (rodzaj === "paste") {
      if (element.id !== "faktyczna" || typeof polecenie.wartosc !== "string" || polecenie.wartosc.length > 200000 ||
          typeof polecenie.tekst !== "string" || polecenie.tekst.length > 200000 || typeof polecenie.html !== "string" || polecenie.html.length > 2000000 ||
          !Number.isInteger(polecenie.poczatek) || !Number.isInteger(polecenie.koniec) || polecenie.poczatek < 0 || polecenie.koniec < polecenie.poczatek || polecenie.koniec > polecenie.wartosc.length) throw new Error("Nieprawidłowe dane wklejenia.");
      element.value = polecenie.wartosc;
      element.setSelectionRange(polecenie.poczatek, polecenie.koniec);
      asystent.wklejListeUczestnikow(polecenie.tekst, polecenie.html);
      return;
    }
    if (["input", "change", "blur", "keydown"].includes(rodzaj)) {
      if (typeof polecenie.wartosc === "string" && "value" in element && polecenie.wartosc.length <= 200000) element.value = polecenie.wartosc;
      if (typeof polecenie.zaznaczony === "boolean" && "checked" in element) element.checked = polecenie.zaznaczony;
    }
    if (rodzaj === "click") element.click();
    else if (rodzaj === "keydown" && polecenie.klawisz === "Enter") element.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    else if (rodzaj !== "keydown") element.dispatchEvent(new Event(rodzaj, { bubbles: rodzaj !== "blur" }));
  }
  widok.cien.addEventListener("click", zdarzenie => {
    const element = zdarzenie.target;
    const naglowek = element.closest?.("summary");
    const sekcja = naglowek?.parentElement;
    if (!zdarzenie.isTrusted || zdarzenie.defaultPrevented || sekcja?.tagName !== "DETAILS" ||
        sekcja.firstElementChild !== naglowek || element.isContentEditable ||
        element.closest('a,button,input,select,textarea,label,[role="button"],[role="link"]')) return;
    synchronizacjaSekcji.ostatniaZmiana = { klucz: klucz(sekcja), zrodlo: "panelPlywajacy", poprzedni: sekcja.open, otwarty: !sekcja.open };
  });
  chrome.runtime.onMessage.addListener((wiadomosc, nadawca, odpowiedz) => {
    if (wiadomosc?.kanal !== "asystent-panel" || nadawca.id !== chrome.runtime.id || nadawca.tab ||
        nadawca.url !== chrome.runtime.getURL("tlo.js")) return;
    void asystent.gotowoscPanelu.then(() => { try {
      if (wiadomosc.typ === "raport") {
        odpowiedz({ raport: widok.stanTechniczny() });
      } else if (wiadomosc.typ === "stan") {
        sesja = wiadomosc.sesja;
        widok.polaczenie(true);
        widok.ustawTryb("boczny");
        odpowiedz({ stan: pobierzStan() });
      } else if (wiadomosc.typ === "akcja") {
        wykonaj(wiadomosc);
        // Blur/Enter mogą odtwarzać edytory dopiero po zakończeniu bieżącego zdarzenia.
        if (wiadomosc.zdarzenie === "ustawStanSekcji") odpowiedz({ stan: pobierzStan() });
        else setTimeout(() => {
          try { odpowiedz({ stan: pobierzStan() }); }
          catch (blad) { odpowiedz({ blad: blad.message, kod: "COMMAND_REJECTED" }); }
        }, 0);
      } else if (wiadomosc.typ === "rozlaczono" && wiadomosc.sesja === sesja) {
        widok.polaczenie(false);
        odpowiedz({ gotowe: true });
      } else if (wiadomosc.typ === "plywajacy") {
        sesja = null;
        widok.ustawTryb("plywajacy");
        odpowiedz({ gotowe: true });
      }
    } catch (blad) {
      asystent.statusOperacji("COMMAND_REJECTED", { kontekst: { operacja: "polaczenie" } }, "komunikacja");
      odpowiedz({ blad: blad.message, kod: "COMMAND_REJECTED" });
    } });
    return true;
  });
  asystent.kontrolerPanelu = { pobierzStan, pobierzKontekst, synchronizacjaSekcji };
  void asystent.gotowoscPanelu.then(() => { ostatniKontekst = pobierzKontekst(); });
})();
