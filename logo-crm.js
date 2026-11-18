(() => {
  "use strict";
  if (globalThis.AsystentLogoCRM) return;
  function normalizujNazwe(nazwa) {
    const tekst = typeof nazwa === "string" ? nazwa : "";
    return [...tekst.normalize("NFC").replace(/[\[\]]/g, "").replace(/[\u0000-\u001f\u007f]/g, " ")
      .trim().replace(/\s+/g, " ").toLocaleUpperCase("pl-PL")].slice(0, 24).join("").trim() || "UŻYTKOWNIK";
  }
  function odczytajKonfiguracje(zapis) {
    return { wlaczone: zapis?.wlaczone !== false,
      wyswietlanaNazwa: normalizujNazwe(zapis?.wyswietlanaNazwa ?? "KACPER") };
  }
  globalThis.AsystentLogoCRM = { normalizujNazwe, odczytajKonfiguracje };
  if (typeof location === "undefined" || location.origin !== "https://crm-semper.pl" ||
      !location.pathname.startsWith("/cmr/wavepanel/") || document.querySelector('input[type="password"]')) return;

  let konfiguracja;
  let oryginal;
  let logo;
  let nazwa;
  let tresc;
  let konflikt = false;
  let klatka;
  let zmienionoZapis = false;
  const obserwatorRozmiaru = new ResizeObserver(zaplanujPozycje);
  const obserwator = new MutationObserver(zmiany => {
    if (oryginal && (!oryginal.isConnected || logo && !logo.isConnected) || zmiany.some(zmiana =>
      [...zmiana.addedNodes].some(wezel => wezel.nodeType === 1 &&
        (wezel.matches("#logo2,#kacper-crm-logo") || wezel.querySelector("#logo2,#kacper-crm-logo"))))) zastosuj();
    else if (logo) zaplanujPozycje();
  });
  function przywroc() {
    obserwatorRozmiaru.disconnect();
    oryginal?.classList.remove("asystent-logo-crm-oryginal");
    logo?.remove();
    // CRM może sklonować nagłówek razem z naszą nakładką i klasą.
    document.querySelectorAll("#asystent-logo-crm").forEach(wezel => wezel.remove());
    document.querySelectorAll("#logo2.asystent-logo-crm-oryginal").forEach(wezel => wezel.classList.remove("asystent-logo-crm-oryginal"));
    logo = nazwa = tresc = undefined;
  }
  function obserwuj() {
    obserwator.disconnect();
    if (konflikt || !konfiguracja?.wlaczone) return;
    // Po odnalezieniu logo obserwujemy tylko jego otoczenie i bezpośrednie dzieci przodków.
    // Szersze wyszukiwanie działa wyłącznie podczas oczekiwania na nagłówek.
    if (!oryginal?.isConnected || !oryginal.parentElement) {
      obserwator.observe(document.documentElement, { childList: true, subtree: true });
      return;
    }
    obserwator.observe(oryginal.parentElement, { childList: true, subtree: true });
    for (let przodek = oryginal.parentElement.parentElement; przodek; przodek = przodek.parentElement) {
      obserwator.observe(przodek, { childList: true });
    }
  }
  function ustawPozycje() {
    klatka = undefined;
    if (!logo?.isConnected || !oryginal?.isConnected) return;
    const polozenieOryginalu = oryginal.getBoundingClientRect();
    const obszar = { left: polozenieOryginalu.left, top: polozenieOryginalu.top,
      width: polozenieOryginalu.width, height: polozenieOryginalu.height };
    logo.hidden = !obszar.width || !obszar.height || getComputedStyle(oryginal).visibility === "hidden";
    if (logo.hidden) return;
    const naglowek = oryginal.closest(".top,header");
    if (naglowek) {
      const granice = naglowek.getBoundingClientRect();
      obszar.height = Math.min(50, granice.height);
      obszar.top = Math.max(granice.top, Math.min(granice.bottom - obszar.height,
        polozenieOryginalu.top + (polozenieOryginalu.height - obszar.height) / 2));
      let prawaKrawedz = Math.min(granice.right, innerWidth) - 8;
      // Wolna przestrzeń nagłówka pozwala zachować rozmiary starego userscriptu.
      // Zatrzymujemy nakładkę przed pozostałymi elementami, bez przesuwania układu CRM.
      for (const element of naglowek.children) {
        if (element.contains(oryginal) || element === logo) continue;
        const graniceElementu = element.getBoundingClientRect();
        if (graniceElementu.width && graniceElementu.height && graniceElementu.right > obszar.left &&
            graniceElementu.top < obszar.top + obszar.height && graniceElementu.bottom > obszar.top &&
            getComputedStyle(element).visibility !== "hidden") {
          prawaKrawedz = Math.min(prawaKrawedz, graniceElementu.left - 12);
        }
      }
      obszar.width = Math.min(tresc.scrollWidth, Math.max(0, prawaKrawedz - obszar.left));
      if (!obszar.width || !obszar.height) {
        logo.hidden = true;
        oryginal.classList.remove("asystent-logo-crm-oryginal");
        return;
      }
    }
    const rodzic = logo.offsetParent;
    const polozenie = rodzic?.getBoundingClientRect();
    const korzen = !rodzic || rodzic === document.body && getComputedStyle(rodzic).position === "static";
    logo.style.left = `${obszar.left + (korzen ? scrollX : -polozenie.left - rodzic.clientLeft + rodzic.scrollLeft)}px`;
    logo.style.top = `${obszar.top + (korzen ? scrollY : -polozenie.top - rodzic.clientTop + rodzic.scrollTop)}px`;
    logo.style.width = `${obszar.width}px`;
    logo.style.height = `${obszar.height}px`;
    const skala = Math.min(1, obszar.width / tresc.scrollWidth, obszar.height / 50);
    tresc.style.transform = `scale(${skala})`;
    // Oryginał zachowuje wymiary i obszar klikania; nakładka nie przechwytuje nawigacji.
    oryginal.classList.add("asystent-logo-crm-oryginal");
  }
  function zaplanujPozycje() {
    if (!klatka) klatka = requestAnimationFrame(ustawPozycje);
  }
  function zastosuj() {
    if (!konfiguracja) return;
    if (document.getElementById("kacper-crm-logo")) konflikt = true;
    if (konflikt || !konfiguracja.wlaczone) {
      przywroc();
      obserwuj();
      return;
    }
    const znaleziony = document.getElementById("logo2");
    if (znaleziony !== oryginal || !logo?.isConnected) {
      przywroc();
      oryginal = znaleziony;
      if (oryginal instanceof HTMLElement && oryginal.parentElement &&
          !oryginal.matches("html,body,input,select,textarea,button,nav,ul,menu,form") &&
          !oryginal.querySelector("input,select,textarea,button,nav,ul,menu")) {
        logo = document.createElement("span");
        logo.id = "asystent-logo-crm";
        logo.setAttribute("aria-hidden", "true");
        tresc = document.createElement("span");
        tresc.className = "asystent-logo-crm-tresc";
        for (const [klasa, tekst] of [["ikona", "🗿"], ["crm", "CRM:"], ["nazwa", ""]]) {
          const czesc = document.createElement("span");
          czesc.className = `asystent-logo-crm-${klasa}`;
          czesc.textContent = tekst;
          tresc.append(czesc);
          if (klasa === "nazwa") nazwa = czesc;
        }
        logo.append(tresc);
        oryginal.after(logo);
        obserwatorRozmiaru.observe(oryginal);
        obserwatorRozmiaru.observe(oryginal.parentElement);
        const naglowek = oryginal.closest(".top,header");
        if (naglowek) {
          obserwatorRozmiaru.observe(naglowek);
          for (const element of naglowek.children) obserwatorRozmiaru.observe(element);
        }
      }
    }
    if (nazwa) {
      const tekst = `[${konfiguracja.wyswietlanaNazwa}]`;
      if (nazwa.textContent !== tekst) nazwa.textContent = tekst;
      ustawPozycje();
    }
    obserwuj();
  }
  // Nasłuch poprzedza odczyt, aby starszy wynik get() nie nadpisał nowszej zmiany.
  chrome.storage.onChanged.addListener((zmiany, obszar) => {
    if (obszar !== "local" || !zmiany.asystentLogoCRM) return;
    zmienionoZapis = true;
    konfiguracja = odczytajKonfiguracje(zmiany.asystentLogoCRM.newValue);
    zastosuj();
  });
  void chrome.storage.local.get("asystentLogoCRM").then(zapis => {
    if (!zmienionoZapis) konfiguracja = odczytajKonfiguracje(zapis.asystentLogoCRM);
    zastosuj();
  }).catch(() => { /* Bez dostępu do pamięci pozostawiamy oryginalne logo. */ });
  addEventListener("resize", zaplanujPozycje);
  addEventListener("scroll", zaplanujPozycje, true);
})();
