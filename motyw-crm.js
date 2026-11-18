(() => {
  "use strict";
  if (globalThis.AsystentMotywCRM) return;
  const klucz = "asystentMotywCRM";
  const atrybut = "data-asystent-crm-motyw";
  const atrybutPanelu = "data-asystent-panel-motyw";
  const system = globalThis.matchMedia?.("(prefers-color-scheme: dark)");
  const panele = new Map();
  const tytulyBreadcrumbow = new Map();
  let konfiguracja = normalizujKonfiguracje();
  let rozpoznanoCRM = false;
  let numerZmiany = 0;
  let odswiezKontrast = () => {};
  let ustawPriorytety = () => {};
  function normalizujKonfiguracje(zapis) {
    return {
      crm: ["oryginalny", "dark-emerald", "automatyczny"].includes(zapis?.crm) ? zapis.crm : "oryginalny",
      panel: ["dopasuj", "jasny", "dark-emerald"].includes(zapis?.panel) ? zapis.panel : "dopasuj"
    };
  }
  function czyCiemnyCRM() {
    return konfiguracja.crm === "dark-emerald" || konfiguracja.crm === "automatyczny" && system?.matches === true;
  }
  function ustawAtrybut(element, nazwa, ciemny) {
    if (!element) return;
    if (ciemny) element.setAttribute(nazwa, "dark-emerald");
    else element.removeAttribute(nazwa);
  }
  function ustawTytulyBreadcrumbow(ciemny) {
    if (typeof document === "undefined") return;
    if (ciemny) {
      document.querySelectorAll("ul.sub_menu li:last-child a").forEach(odnosnik => {
        if (!tytulyBreadcrumbow.has(odnosnik)) tytulyBreadcrumbow.set(odnosnik, odnosnik.getAttribute("title"));
        if (!odnosnik.hasAttribute("title")) odnosnik.setAttribute("title", odnosnik.textContent.trim());
      });
    } else {
      for (const [odnosnik, tytul] of tytulyBreadcrumbow) {
        if (tytul === null) odnosnik.removeAttribute("title");
        else odnosnik.setAttribute("title", tytul);
      }
      tytulyBreadcrumbow.clear();
    }
  }
  function zastosuj() {
    const ciemny = czyCiemnyCRM();
    const ciemnyPanel = konfiguracja.panel === "dark-emerald" || konfiguracja.panel === "dopasuj" && ciemny;
    ustawAtrybut(document.documentElement, atrybut, rozpoznanoCRM && ciemny);
    ustawTytulyBreadcrumbow(rozpoznanoCRM && ciemny);
    ustawPriorytety(rozpoznanoCRM && ciemny);
    odswiezKontrast();
    for (const [gospodarz, przycisk] of panele) {
      ustawAtrybut(gospodarz, atrybutPanelu, ciemnyPanel);
      if (!przycisk) continue;
      przycisk.textContent = ciemny ? "🌙" : "☀️";
      przycisk.title = `Motyw CRM: ${ciemny ? "Dark Emerald" : "oryginalny"}${konfiguracja.crm === "automatyczny" ? " (automatyczny)" : ""}. Włącz ${ciemny ? "oryginalny" : "Dark Emerald"}.`;
      przycisk.setAttribute("aria-label", przycisk.title);
      przycisk.setAttribute("aria-pressed", String(ciemny));
    }
  }
  async function zapiszKonfiguracje(zmiana) {
    // Oddzielny klucz chroni stan roboczy i pozostałe ustawienia Asystenta.
    const zapis = await chrome.storage.local.get(klucz);
    const nowa = normalizujKonfiguracje({ ...normalizujKonfiguracje(zapis[klucz]), ...zmiana });
    await chrome.storage.local.set({ [klucz]: nowa });
    konfiguracja = nowa;
    zastosuj();
  }
  function podlaczPanel(gospodarz, przycisk) {
    panele.set(gospodarz, przycisk);
    if (przycisk) przycisk.hidden = false;
    // Kliknięcie motywu nie przejmuje fokusu ani nie zamyka popupów CRM.
    przycisk?.addEventListener("pointerdown", zdarzenie => zdarzenie.stopPropagation());
    przycisk?.addEventListener("mousedown", zdarzenie => { zdarzenie.preventDefault(); zdarzenie.stopPropagation(); });
    przycisk?.addEventListener("click", async zdarzenie => {
      zdarzenie.stopPropagation();
      przycisk.disabled = true;
      try { await zapiszKonfiguracje({ crm: czyCiemnyCRM() ? "oryginalny" : "dark-emerald" }); }
      catch { przycisk.title = "Nie udało się zapisać motywu. Spróbuj ponownie."; przycisk.setAttribute("aria-label", przycisk.title); }
      finally { przycisk.disabled = false; }
    });
    zastosuj();
  }
  globalThis.AsystentMotywCRM = { normalizujKonfiguracje, zapiszKonfiguracje, podlaczPanel };
  if (typeof document === "undefined" || !globalThis.chrome?.storage?.local) return;

  chrome.storage.onChanged.addListener((zmiany, obszar) => {
    if (obszar !== "local" || !zmiany[klucz]) return;
    numerZmiany++;
    konfiguracja = normalizujKonfiguracje(zmiany[klucz].newValue);
    zastosuj();
  });
  const numerOdczytu = numerZmiany;
  void chrome.storage.local.get(klucz).then(zapis => {
    if (numerZmiany !== numerOdczytu) return;
    konfiguracja = normalizujKonfiguracje(zapis[klucz]);
    zastosuj();
  }).catch(() => { /* Brak pamięci pozostawia oryginalny wygląd. */ });
  system?.addEventListener("change", zastosuj);

  if (location.protocol !== "https:" || location.hostname !== "crm-semper.pl" || !location.pathname.startsWith("/cmr/wavepanel/")) return;
  const adres = new URL(location.href);
  if (/(?:^|[\/_-])(?:druk|print|pdf|dyplom|certyfikat|zaswiadczenie|lista_obecnosci)(?:[_.\/-]|$)/i.test(adres.pathname) ||
      ["druk", "print", "pdf"].some(nazwa => adres.searchParams.has(nazwa) && !["0", "false"].includes(adres.searchParams.get(nazwa)))) return;
  // Dokumenty bez powłoki CRM, edytory treści oraz ramki pozostają poza motywem.
  const powloka = ".body, .top, .w_top, .main_menu, #menu23";
  const powierzchnie = ".body, .top, .main, .w_top, .body_foot, .lista, .lista2, .text_tbl, .td, .tdr, .tdc2, .tbr, .menu, .main_menu, .main_menu_act, .icon_des, .sub_menu, #menu, #menu23, td, th, tr, .uwagi_pop";
  const znacznikTla = "data-asystent-motyw-tlo";
  const znacznikTekstu = "data-asystent-motyw-tekst";
  const probkaKoloru = document.createElement("canvas").getContext("2d");
  const priorytety = new Map();
  const wlasneStyle = new WeakMap();
  const druk = globalThis.matchMedia?.("print");
  const dekoracyjne = ".body, .main, .body_foot, .top, .w_top, .menu, .main_menu, .sub_menu, #menu, #menu23, .uwagi_pop, .lista, .lista2, .text_tbl";
  // Inline !important wygrywa z arkuszem: osłabiamy tylko kolidujące deklaracje,
  // zachowując wartość i przywracając priorytet po wyłączeniu motywu.
  ustawPriorytety = ciemny => {
    ciemny = ciemny && !druk?.matches;
    for (const [element, deklaracje] of priorytety) {
      if (!element.isConnected) { priorytety.delete(element); continue; }
      for (const [nazwa, wartosc] of deklaracje) {
        if (element.style.getPropertyValue(nazwa) !== wartosc) { deklaracje.delete(nazwa); continue; }
        const priorytet = ciemny ? "" : "important";
        if (element.style.getPropertyPriority(nazwa) !== priorytet) element.style.setProperty(nazwa, wartosc, priorytet);
      }
      wlasneStyle.set(element, element.getAttribute("style"));
    }
  };
  function zapamietajPriorytet(element, nazwa) {
    if (element.style.getPropertyPriority(nazwa) !== "important") return;
    if (!priorytety.has(element)) priorytety.set(element, new Map());
    priorytety.get(element).set(nazwa, element.style.getPropertyValue(nazwa));
  }
  function odczytajKolor(kolor) {
    if (!probkaKoloru || !CSS.supports("color", kolor)) return null;
    probkaKoloru.fillStyle = kolor;
    const wartosc = probkaKoloru.fillStyle;
    const kanaly = wartosc.match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([\d.]+))?\)$/);
    const szesnastkowy = wartosc.match(/^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i);
    return szesnastkowy ? [...szesnastkowy.slice(1).map(kanal => parseInt(kanal, 16)), 1] : kanaly ? [...kanaly.slice(1, 4).map(Number), Number(kanaly[4] ?? 1)] : null;
  }
  odswiezKontrast = (korzen = document) => {
    if (!document.documentElement?.hasAttribute(atrybut)) return;
    const selektor = `[${znacznikTla}="funkcyjne"]`;
    const elementy = [...korzen.querySelectorAll(selektor)];
    if (korzen.matches?.(selektor)) elementy.unshift(korzen);
    for (const element of elementy) {
      let przezroczystosc = 1;
      const skladowe = [0, 0, 0];
      for (let przodek = element; przodek && przezroczystosc > .001; przodek = przodek.parentElement) {
        const kolor = odczytajKolor(getComputedStyle(przodek).backgroundColor);
        if (!kolor) continue;
        skladowe.forEach((_, indeks) => { skladowe[indeks] += kolor[indeks] * kolor[3] * przezroczystosc; });
        przezroczystosc *= 1 - kolor[3];
      }
      const jasnosc = skladowe.map(kanal => kanal / 255).map(kanal => kanal <= .04045 ? kanal / 12.92 : ((kanal + .055) / 1.055) ** 2.4)
        .reduce((suma, kanal, indeks) => suma + kanal * [.2126, .7152, .0722][indeks], 0);
      element.setAttribute(znacznikTekstu, jasnosc > .179 ? "ciemny" : "jasny");
    }
  };
  function oznaczTlo(element) {
    const tlo = getComputedStyle(element).backgroundColor;
    element.removeAttribute(znacznikTla);
    element.removeAttribute(znacznikTekstu);
    if (element.matches(dekoracyjne)) zapamietajPriorytet(element, "background-image");
    const kolor = /^(?:[\da-f]{3}|[\da-f]{6})$/i.test(tlo) ? "#" + tlo : tlo;
    const skladowe = odczytajKolor(kolor);
    if (!skladowe || skladowe[3] === 0) return;
    const wyroznienieAsystenta = element.matches(".asystent-crm-autofill-komorka, tr:is(.asystent-crm-zgodny, .asystent-crm-weryfikacja, .asystent-crm-brak) > :is(td, th)") &&
      ["rgb(226, 245, 233)", "rgb(255, 240, 213)", "rgb(255, 228, 228)", "rgb(230, 244, 223)"].includes(tlo);
    // Canvas normalizuje również nazwy i HSL, bez zmiany stylu elementu CRM.
    if (wyroznienieAsystenta || Math.max(...skladowe.slice(0, 3)) - Math.min(...skladowe.slice(0, 3)) <= 18) {
      element.setAttribute(znacznikTla, "neutralne");
      zapamietajPriorytet(element, "background-color");
    } else {
      element.setAttribute(znacznikTla, "funkcyjne");
    }
    if (element.matches("td, th") || element.getAttribute(znacznikTla) === "funkcyjne") element.querySelectorAll("[style]").forEach(potomek => zapamietajPriorytet(potomek, "color"));
    zapamietajPriorytet(element, "color");
  }
  function oznaczFragment(korzen) {
    if (korzen.nodeType !== 1) return;
    if (korzen.matches(powierzchnie)) oznaczTlo(korzen);
    korzen.querySelectorAll(powierzchnie).forEach(oznaczTlo);
  }
  function rozpoznajCRM() {
    if (!document.documentElement) return;
    const rozpoznano = Boolean(document.querySelector(powloka)) && !document.querySelector('input[type="password"]');
    if (rozpoznano === rozpoznanoCRM) return;
    rozpoznanoCRM = rozpoznano;
    zastosuj();
  }
  function odswiezFragmenty(korzenie) {
    const ciemny = document.documentElement?.getAttribute(atrybut);
    // Odczytujemy kaskadę CRM bez własnych nadpisań; przywrócenie jest synchroniczne,
    // przed kolejnym malowaniem strony. Nie zapisujemy obliczonych kolorów inline.
    document.documentElement?.removeAttribute(atrybut);
    ustawPriorytety(false);
    korzenie.forEach(oznaczFragment);
    if (ciemny) document.documentElement.setAttribute(atrybut, ciemny);
    ustawPriorytety(Boolean(ciemny));
    odswiezKontrast();
  }
  const obserwator = new MutationObserver(zmiany => {
    const korzenie = new Set();
    for (const zmiana of zmiany) {
      if (zmiana.type === "attributes") {
        if (zmiana.attributeName === "style" && wlasneStyle.has(zmiana.target) && wlasneStyle.get(zmiana.target) === zmiana.target.getAttribute("style")) continue;
        const korzen = zmiana.target.matches(powierzchnie) ? zmiana.target : zmiana.target.closest(`td, th, [${znacznikTla}="funkcyjne"]`);
        if (korzen) korzenie.add(korzen);
      } else {
        if (zmiana.target.matches?.(powierzchnie)) korzenie.add(zmiana.target);
        zmiana.addedNodes.forEach(wezel => { if (wezel.nodeType === 1) korzenie.add(wezel); });
      }
    }
    ustawTytulyBreadcrumbow(Boolean(document.documentElement?.hasAttribute(atrybut)));
    if (korzenie.size) odswiezFragmenty(korzenie);
    rozpoznajCRM();
  });
  obserwator.observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ["style", "bgcolor", "class"] });
  const zmienioneWiersze = new Set();
  let klatkaKontrastu = 0;
  for (const nazwa of ["pointerover", "pointerout", "pointerdown", "pointerup", "focusin", "focusout", "change"]) document.addEventListener(nazwa, zdarzenie => {
    if (!document.documentElement?.hasAttribute(atrybut)) return;
    const korzen = zdarzenie.target.closest?.(`tr, [${znacznikTla}="funkcyjne"]`);
    if (!korzen) return;
    zmienioneWiersze.add(korzen);
    if (!klatkaKontrastu) klatkaKontrastu = requestAnimationFrame(() => {
      klatkaKontrastu = 0;
      zmienioneWiersze.forEach(odswiezKontrast);
      zmienioneWiersze.clear();
    });
  }, true);
  druk?.addEventListener("change", () => ustawPriorytety(Boolean(document.documentElement?.hasAttribute(atrybut))));
  globalThis.addEventListener("beforeprint", () => ustawPriorytety(false));
  globalThis.addEventListener("afterprint", () => ustawPriorytety(Boolean(document.documentElement?.hasAttribute(atrybut))));
  document.addEventListener("load", zdarzenie => {
    if (zdarzenie.target.matches?.('link[rel="stylesheet"]')) odswiezFragmenty([document.documentElement]);
  }, true);
  document.addEventListener("DOMContentLoaded", () => odswiezFragmenty([document.documentElement]), { once: true });
  if (document.documentElement) odswiezFragmenty([document.documentElement]);
  rozpoznajCRM();
})();
