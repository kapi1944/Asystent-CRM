(() => {
  "use strict";
  const gospodarz = document.getElementById("widok");
  const cien = gospodarz.attachShadow({ mode: "open" });
  globalThis.AsystentMotywCRM.podlaczPanel(document.documentElement, document.getElementById("przelacz-motyw"));
  globalThis.AsystentMotywCRM.podlaczPanel(gospodarz);
  gospodarz.classList.add("widok-boczny");
  const styl = document.createElement("style");
  const tresc = document.createElement("div");
  cien.append(styl, tresc);
  const stanPolaczenia = document.getElementById("polaczenie");
  const powrot = document.getElementById("powrot");
  const przyciskPonowienia = document.getElementById("polacz");
  const asystent = globalThis.AsystentCRM;
  const dozwoloneSkale = [70, 80, 90, 100, 110, 120];
  const kluczSkali = "skalaPaneluBocznego";
  let ustawienia = {};
  let skala = 90;
  let kolejkaZapisuSkali = Promise.resolve();
  function ustawSkale(wartosc) {
    skala = dozwoloneSkale.includes(Number(wartosc)) ? Number(wartosc) : 90;
    document.getElementById("skala-wartosc").textContent = skala + "%";
    tresc.style.zoom = String(skala / 100);
    document.getElementById("skala-zmniejsz").disabled = skala === 70;
    document.getElementById("skala-zwieksz").disabled = skala === 120;
  }
  function zapiszSkale() {
    const zapisywanaSkala = skala;
    kolejkaZapisuSkali = kolejkaZapisuSkali.then(async () => {
      const zapis = await chrome.storage.local.get("asystentUstawienia");
      ustawienia = { ...zapis.asystentUstawienia, [kluczSkali]: zapisywanaSkala };
      await chrome.storage.local.set({ asystentUstawienia: ustawienia });
    }).catch(() => {
      stanPolaczenia.textContent = "Błąd zapisu ustawień";
      stanPolaczenia.title = "Nie udało się zapisać skali interfejsu.";
      stanPolaczenia.setAttribute("aria-label", stanPolaczenia.title);
      stanPolaczenia.dataset.statusTyp = "ERROR";
    });
    return kolejkaZapisuSkali;
  }
  document.getElementById("skala-zmniejsz").addEventListener("click", () => { ustawSkale(skala - 10); void zapiszSkale(); });
  document.getElementById("skala-domyslna").addEventListener("click", () => { ustawSkale(100); void zapiszSkale(); });
  document.getElementById("skala-zwieksz").addEventListener("click", () => { ustawSkale(skala + 10); void zapiszSkale(); });
  void chrome.storage.local.get("asystentUstawienia").then(zapis => {
    ustawienia = zapis.asystentUstawienia || {};
    ustawSkale(ustawienia[kluczSkali]);
  }).catch(() => ustawSkale(90));
  document.getElementById("wersja-rozszerzenia").textContent = "Wersja: " + chrome.runtime.getManifest().version;
  document.getElementById("ustawienia").addEventListener("click", () => {
    void chrome.runtime.openOptionsPage();
  });
  const rejestrStatusow = asystent.utworzRejestrStatusow();
  let stanTechniczny = {};
  let stanKomunikacji = "oczekiwanie";
  function pokazStatusPolaczenia(kod, komunikat) {
    const status = rejestrStatusow.dodaj(asystent.utworzStatus(kod, { komunikat, kontekst: { operacja: "polaczenie" } }), "polaczenie");
    if (!["CONNECTION_READY", "CONNECTION_PENDING", "CONNECTION_LOST", "CONNECTION_TIMEOUT", "COMMAND_REJECTED", "PANEL_FLOATING_ACTIVE"].includes(kod)) return;
    asystent.pokazStatus(stanPolaczenia, status);
    const etykiety = { CONNECTION_READY: "CRM", CONNECTION_PENDING: "Łączenie", CONNECTION_LOST: "Rozłączono", CONNECTION_TIMEOUT: "Brak odpowiedzi", COMMAND_REJECTED: "Problem z CRM", PANEL_FLOATING_ACTIVE: "Panel pływający" };
    stanPolaczenia.textContent = etykiety[kod];
    stanPolaczenia.title = komunikat || status.title;
    stanPolaczenia.setAttribute("aria-label", "Stan CRM: " + (komunikat || status.tytul));
    przyciskPonowienia.hidden = stanKomunikacji !== "rozlaczono";
  }
  document.getElementById("serwis-generuj").addEventListener("click", () => {
    const raport = asystent.generujRaportSerwisowy({ ...stanTechniczny, trybPanelu: "boczny", polaczenie: stanKomunikacji }, [...(stanTechniczny.zdarzenia || []), ...rejestrStatusow.odczytaj()]);
    document.getElementById("serwis-raport").value = JSON.stringify(raport, null, 2);
    document.getElementById("serwis-kopiuj").disabled = false;
  });
  document.getElementById("serwis-kopiuj").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(document.getElementById("serwis-raport").value); pokazStatusPolaczenia("REPORT_COPIED"); }
    catch { pokazStatusPolaczenia("CLIPBOARD_FAILED"); }
  });
  const znaczniki = new Set("div p h2 h3 section details summary header strong span label input textarea select option button a ul li table thead tbody tr th td progress".split(" "));
  const dozwoloneAtrybuty = /^(id|class|type|for|title|placeholder|rows|colspan|min|max|value|step|spellcheck|role|data-status-(kod|typ)|data-stan|aria-[a-z-]+)$/;
  let port;
  let stan;
  let kolejka = [];
  let oczekujace = null;
  let numer = 0;
  let czasOdpowiedzi = 0;
  let wezly = new Map();
  let zegar;
  let oknoWidoku;
  function zablokuj(tekst, wyczysc = true, kod = "CONNECTION_LOST") {
    gospodarz.inert = true;
    powrot.disabled = true;
    stanKomunikacji = kod === "CONNECTION_PENDING" ? "oczekiwanie" : kod === "PANEL_FLOATING_ACTIVE" ? "lokalne" : "rozlaczono";
    pokazStatusPolaczenia(kod, tekst);
    if (wyczysc) { stan = null; kolejka = []; oczekujace = null; wezly.clear(); tresc.replaceChildren(); }
  }
  function wyslijNastepne() {
    if (oczekujace || !port || !kolejka.length) return;
    oczekujace = kolejka.shift();
    czasOdpowiedzi = Date.now();
    try { port.postMessage(oczekujace); }
    catch { rozlacz("Utracono komunikację. Otwórz CRM i połącz ponownie."); }
  }
  function zlec(akcja) {
    if (!stan || gospodarz.inert) return;
    const polecenie = { ...akcja, karta: stan.karta, kontekst: stan.kontekst, numer: ++numer };
    const ostatnie = kolejka.at(-1);
    if (akcja.zdarzenie === "input" && ostatnie?.zdarzenie === "input" && ostatnie.klucz === akcja.klucz) kolejka[kolejka.length - 1] = polecenie;
    else kolejka.push(polecenie);
    powrot.disabled = true;
    const wyborTrybu = cien.getElementById("tryb-panelu");
    if (wyborTrybu) wyborTrybu.disabled = true;
    pokazStatusPolaczenia("CONNECTION_PENDING", "Przekazywanie zmian do CRM…");
    wyslijNastepne();
  }
  function pokaz(opis, stare, nowe) {
    if (typeof opis.tekst === "string") {
      const tekst = stare?.nodeType === Node.TEXT_NODE ? stare : document.createTextNode("");
      if (tekst.textContent !== opis.tekst) tekst.textContent = opis.tekst;
      return tekst;
    }
    if (!znaczniki.has(opis.znacznik)) return document.createTextNode("");
    const element = wezly.get(opis.klucz) || document.createElement(opis.znacznik);
    nowe.set(opis.klucz, element);
    element.dataset.klucz = opis.klucz;
    for (const atrybut of [...element.attributes]) if (!["data-klucz", "open", "hidden", "disabled", "readonly"].includes(atrybut.name) && !Object.hasOwn(opis.atrybuty, atrybut.name)) element.removeAttribute(atrybut.name);
    for (const [nazwa, wartosc] of Object.entries(opis.atrybuty)) if (dozwoloneAtrybuty.test(nazwa) && element.getAttribute(nazwa) !== wartosc) element.setAttribute(nazwa, wartosc);
    if (element.tagName === "A") element.setAttribute("href", "#");
    element.hidden = opis.ukryty === true;
    if ("disabled" in element) element.disabled = opis.nieaktywny === true;
    if ("readOnly" in element) element.readOnly = opis.tylkoOdczyt === true;
    const dzieci = opis.dzieci.map((dziecko, indeks) => pokaz(dziecko, element.childNodes[indeks], nowe));
    dzieci.forEach((dziecko, indeks) => { if (element.childNodes[indeks] !== dziecko) element.insertBefore(dziecko, element.childNodes[indeks] || null); });
    while (element.childNodes.length > dzieci.length) element.lastChild.remove();
    if (element.tagName === "DETAILS" && element.open !== opis.otwarty) element.open = opis.otwarty === true;
    const zmieniany = kolejka.some(polecenie => polecenie.klucz === opis.klucz) || oczekujace?.klucz === opis.klucz;
    if (!zmieniany) {
      if (typeof opis.wartosc === "string" && "value" in element && element.value !== opis.wartosc) {
        element.value = opis.wartosc;
        if (opis.zaznaczenie && element.id === "faktyczna") element.setSelectionRange(...opis.zaznaczenie);
      }
      if (typeof opis.zaznaczony === "boolean" && "checked" in element) element.checked = opis.zaznaczony;
    }
    return element;
  }
  function pokazStan(wiadomosc) {
    if (stan && (stan.karta !== wiadomosc.karta || stan.kontekst.dokument !== wiadomosc.kontekst.dokument || stan.kontekst.wersja !== wiadomosc.kontekst.wersja)) {
      kolejka = []; wezly.clear(); tresc.replaceChildren();
    }
    stan = wiadomosc;
    stanTechniczny = wiadomosc.techniczny || {};
    stanKomunikacji = "polaczono";
    const nowe = new Map();
    const aktywne = cien.activeElement;
    const etykieta = aktywne?.getAttribute("aria-label");
    const poczatek = aktywne?.selectionStart;
    const koniec = aktywne?.selectionEnd;
    styl.textContent = wiadomosc.styl;
    const korzen = pokaz(wiadomosc.widok, tresc.firstChild, nowe);
    if (tresc.firstChild !== korzen) tresc.replaceChildren(korzen);
    korzen.removeAttribute("aria-hidden");
    wezly = nowe;
    gospodarz.inert = false;
    powrot.disabled = kolejka.length > 0;
    const wyborTrybu = cien.getElementById("tryb-panelu");
    if (wyborTrybu && kolejka.length) wyborTrybu.disabled = true;
    pokazStatusPolaczenia(kolejka.length || oczekujace ? "CONNECTION_PENDING" : "CONNECTION_READY", kolejka.length || oczekujace ? "Przekazywanie zmian do CRM…" : wiadomosc.trwa ? "Operacja w toku." : "Połączono z CRM.");
    if (aktywne && !aktywne.isConnected && etykieta) {
      const pole = [...cien.querySelectorAll("input[aria-label]")].find(pole => pole.getAttribute("aria-label") === etykieta);
      pole?.focus();
      if (pole?.type === "text") pole.setSelectionRange(poczatek, koniec);
    }
  }
  function rozlacz(tekst, kod = "CONNECTION_LOST") {
    clearInterval(zegar);
    const poprzedni = port;
    port = null;
    poprzedni?.disconnect();
    zablokuj(tekst, true, kod);
  }
  function polacz() {
    rozlacz("Łączenie z aktywną kartą CRM…", "CONNECTION_PENDING");
    const nowe = chrome.runtime.connect({ name: "asystent-panel-boczny" });
    port = nowe;
    nowe.onMessage.addListener(wiadomosc => {
      if (port !== nowe) return;
      if (wiadomosc.typ === "brak") zablokuj(wiadomosc.tekst, true, Object.hasOwn(asystent.definicjeStatusow, wiadomosc.kod) ? wiadomosc.kod : "CONNECTION_LOST");
      else if (wiadomosc.typ === "blad") {
        kolejka = []; oczekujace = null;
        zablokuj(wiadomosc.tekst, false, "COMMAND_REJECTED");
      } else if (wiadomosc.typ === "stan") {
        oczekujace = null;
        pokazStan(wiadomosc);
        wyslijNastepne();
      }
    });
    nowe.onDisconnect.addListener(() => { if (port === nowe) rozlacz("Utracono połączenie. Połącz ponownie, aby sterować formularzem."); });
    chrome.windows.getCurrent().then(okno => { if (port === nowe) { oknoWidoku = okno.id; oczekujace = { typ: "polacz" }; czasOdpowiedzi = Date.now(); nowe.postMessage({ typ: "polacz", okno: okno.id }); } }).catch(() => rozlacz("Nie można ustalić okna Chrome."));
    zegar = setInterval(() => {
      if (oczekujace && Date.now() - czasOdpowiedzi > 5000) return rozlacz("Przekroczono czas odpowiedzi. Sprawdź kartę CRM przed ponowieniem.", "CONNECTION_TIMEOUT");
      if (!oczekujace && !kolejka.length) { oczekujace = { typ: "odswiez" }; czasOdpowiedzi = Date.now(); nowe.postMessage({ typ: "odswiez" }); }
    }, 1000);
  }
  for (const rodzaj of ["input", "change", "blur", "keydown", "click", "toggle", "paste"]) cien.addEventListener(rodzaj, zdarzenie => {
    const element = zdarzenie.target;
    if (gospodarz.inert || !element.dataset?.klucz) return;
    if (element.readOnly || element.disabled) return;
    if (rodzaj === "paste") {
      if (element.id !== "faktyczna" || !zdarzenie.clipboardData) return;
      const tekst = zdarzenie.clipboardData.getData("text/plain"), html = zdarzenie.clipboardData.getData("text/html");
      if (!tekst && !html) return;
      zdarzenie.preventDefault();
      zlec({ typ: "akcja", klucz: element.dataset.klucz, zdarzenie: "paste", tekst, html,
        wartosc: element.value, poczatek: element.selectionStart, koniec: element.selectionEnd });
      return;
    }
    if (element.id === "tryb-panelu" && rodzaj === "input") return;
    if (rodzaj === "click") {
      const akcja = element.closest("button,a");
      if (!akcja) return;
      zdarzenie.preventDefault();
      if (["kopiuj-raport", "kopiuj-serwisowy"].includes(akcja.id)) {
        void navigator.clipboard.writeText(cien.getElementById(akcja.id === "kopiuj-raport" ? "raport-diagnostyczny" : "raport-serwisowy").value).then(() => pokazStatusPolaczenia("REPORT_COPIED")).catch(() => pokazStatusPolaczenia("CLIPBOARD_FAILED"));
        return;
      }
      zlec({ typ: "akcja", klucz: akcja.dataset.klucz, zdarzenie: "click" });
      return;
    }
    if (rodzaj === "change" && element.id === "tryb-panelu") { if (element.value === "plywajacy") powrot.click(); return; }
    if (rodzaj === "keydown" && (zdarzenie.key !== "Enter" || element.matches("#szkolenia-z-tabelki textarea"))) return;
    if (rodzaj === "keydown") zdarzenie.preventDefault();
    if (rodzaj === "blur" && !element.matches("input,textarea")) return;
    if (rodzaj === "toggle" && element.tagName !== "DETAILS") return;
    zlec({ typ: "akcja", klucz: element.dataset.klucz, zdarzenie: rodzaj, wartosc: element.value, zaznaczony: element.checked, otwarty: element.open, klawisz: zdarzenie.key });
  }, true);
  powrot.addEventListener("click", () => {
    zlec({ typ: "plywajacy" });
    gospodarz.inert = true;
    powrot.disabled = true;
  });
  document.getElementById("polacz").addEventListener("click", polacz);
  chrome.runtime.onMessage.addListener((wiadomosc, nadawca) => {
    if (wiadomosc?.kanal === "asystent-panel" && wiadomosc.typ === "wznowWidok" && wiadomosc.okno === oknoWidoku &&
        nadawca.id === chrome.runtime.id && nadawca.url === chrome.runtime.getURL("tlo.js") && !nadawca.tab) polacz();
  });
  window.addEventListener("pagehide", () => rozlacz("Panel zamknięty."));
  polacz();
})();
