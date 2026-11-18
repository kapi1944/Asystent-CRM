(() => {
  "use strict";
  if (globalThis.AsystentOpiekunowieCRM || location.pathname !== "/cmr/wavepanel/szko.php") return;
  const definicje = [
    { klucz: "dawid", nazwa: "Dawid", kolor: "#F6B26B" },
    { klucz: "iza", nazwa: "Iza", kolor: "#FFE599" },
    { klucz: "kamila", nazwa: "Kamila", kolor: "#9FC5E8" },
    { klucz: "kasia", nazwa: "Kasia RB", kolor: "#FCE4D6" }
  ];
  let konfiguracja;
  let widok;
  let rewizja = 0;
  let termin;
  let oczekujacyKlucz;
  let zaplanowano = false;
  let zmianaSkrotu = false;
  let liczbaUruchomien = 0;
  let liczbaWyszukiwan = 0;
  let biblioteka;
  const normalizuj = tekst => String(tekst || "").normalize("NFC").replace(/\s+/g, " ").trim().replace(/\s*[:*]$/, "").toLocaleLowerCase("pl-PL");
  function opisPola(pole) {
    const etykiety = [...pole.labels || []].map(etykieta => {
      const kopia = etykieta.cloneNode(true);
      kopia.querySelectorAll("input,select,textarea,.chosen-container,.select2-container,.asystent-opiekunowie").forEach(element => element.remove());
      return normalizuj(kopia.textContent);
    });
    etykiety.push(normalizuj(pole.getAttribute("aria-label")));
    const poprzedni = pole.previousElementSibling;
    if (poprzedni?.matches("label,span,div,td,th")) etykiety.push(normalizuj(poprzedni.textContent));
    return etykiety;
  }
  function rozpoznaj() {
    if (location.pathname !== "/cmr/wavepanel/szko.php" || new URLSearchParams(location.search).has("show")) return null;
    const pasujace = [];
    for (const formularz of document.forms) {
      const adres = new URL(formularz.action || location.href, location.href);
      if (adres.origin !== location.origin || adres.pathname !== "/cmr/wavepanel/szko.php") continue;
      const pola = [...formularz.querySelectorAll("input,select")].filter(pole => pole.form === formularz && pole.type !== "hidden");
      const etykiety = pola.flatMap(opisPola);
      if (!["rodzaj szkolenia", "termin od", "termin do", "obszar tematyczny", "trener"].every(nazwa => etykiety.includes(nazwa))) continue;
      const opiekunowie = pola.filter(pole => pole.tagName === "SELECT" && !pole.multiple && opisPola(pole).includes("opiekun"));
      const przyciski = [...formularz.querySelectorAll('button,input[type="submit"],input[type="button"],a')];
      const szukaj = przyciski.filter(przycisk => normalizuj(przycisk.tagName === "INPUT" ? przycisk.value : przycisk.textContent) === "szukaj");
      const czysc = przyciski.filter(przycisk => ["czyść", "wyczyść"].includes(normalizuj(przycisk.tagName === "INPUT" ? przycisk.value : przycisk.textContent)));
      if (opiekunowie.length !== 1 || szukaj.length !== 1 || czysc.length !== 1 ||
          !(opiekunowie[0].compareDocumentPosition(czysc[0]) & Node.DOCUMENT_POSITION_FOLLOWING) ||
          !(opiekunowie[0].compareDocumentPosition(szukaj[0]) & Node.DOCUMENT_POSITION_FOLLOWING)) continue;
      pasujace.push({ formularz, pole: opiekunowie[0], szukaj: szukaj[0], czysc: czysc[0] });
    }
    return pasujace.length === 1 ? pasujace[0] : null;
  }
  function opcjaDla(pole, klucz) {
    const przypisanie = konfiguracja?.mapowanie[klucz];
    if (!przypisanie || pole.disabled || pole.matches(":disabled")) return null;
    const opcje = [...pole.options];
    const poWartosci = opcje.filter(opcja => opcja.value === przypisanie);
    const pasujace = poWartosci.length ? poWartosci : opcje.filter(opcja => normalizuj(opcja.textContent) === normalizuj(przypisanie));
    if (pasujace.length !== 1) return null;
    const opcja = pasujace[0];
    if (!opcja.value || opcja.value === "0" || opcja.disabled || opcja.parentElement?.disabled ||
        opcje.filter(inna => inna.value === opcja.value).length !== 1) return null;
    // Jedna opcja nie może reprezentować dwóch różnych skrótów.
    if (definicje.some(definicja => {
      const innePrzypisanie = konfiguracja.mapowanie[definicja.klucz];
      return definicja.klucz !== klucz && innePrzypisanie &&
        (innePrzypisanie === opcja.value || normalizuj(innePrzypisanie) === normalizuj(opcja.textContent));
    })) return null;
    return opcja;
  }
  function odswiezOznaczenia() {
    if (!widok) return;
    for (const przycisk of widok.siatka.children) {
      const opcja = opcjaDla(widok.pole, przycisk.dataset.opiekun);
      przycisk.disabled = !opcja;
      przycisk.title = opcja ? opcja.textContent.trim() : "Brak jednoznacznej opcji CRM. Sprawdź mapowanie w ustawieniach Asystenta.";
      przycisk.setAttribute("aria-pressed", String(!!opcja && widok.pole.value === opcja.value));
    }
  }
  function anuluj() { rewizja++; clearTimeout(termin); oczekujacyKlucz = undefined; }
  function obserwuj() {
    obserwator.disconnect();
    if (!konfiguracja?.wlaczone) return;
    if (!widok) { obserwator.observe(document, { childList: true, subtree: true }); return; }
    obserwator.observe(widok.formularz, { childList: true, subtree: true, attributes: true, characterData: true,
      attributeFilter: ["disabled", "selected", "value", "name", "id"] });
    for (let przodek = widok.formularz.parentElement; przodek; przodek = przodek.parentElement) obserwator.observe(przodek, { childList: true });
  }
  function podlacz() {
    zaplanowano = false;
    if (typeof globalThis.jQuery === "function" && biblioteka !== globalThis.jQuery) {
      biblioteka?.(document).off(".asystentOpiekunowie");
      biblioteka = globalThis.jQuery;
      biblioteka(document).on("change.asystentOpiekunowie", "select", obsluzZmiane)
        .on("ajaxSend.asystentOpiekunowie", (zdarzenie, zadanie, ustawienia) => {
          liczbaUruchomien++;
          if (!widok) return;
          const adres = new URL(ustawienia.url, location.href);
          const akcja = new URL(widok.formularz.action || location.href, location.href);
          const parametry = new URLSearchParams(adres.search);
          if (typeof ustawienia.data === "string") new URLSearchParams(ustawienia.data).forEach((wartosc, klucz) => parametry.append(klucz, wartosc));
          const pola = [...new FormData(widok.formularz)];
          if (adres.origin === akcja.origin && adres.pathname === akcja.pathname && pola.length >= 5 &&
              widok.pole.name && parametry.getAll(widok.pole.name).includes(widok.pole.value) &&
              pola.every(([klucz, wartosc]) => typeof wartosc === "string" && parametry.getAll(klucz).includes(wartosc))) liczbaWyszukiwan++;
        });
    }
    const znaleziony = konfiguracja?.wlaczone ? rozpoznaj() : null;
    if (!znaleziony || widok?.pole !== znaleziony.pole || !widok?.siatka.isConnected) {
      const ostatniWybor = oczekujacyKlucz;
      anuluj();
      widok?.siatka.remove();
      widok = null;
      document.querySelectorAll(".asystent-opiekunowie").forEach(element => element.remove());
      if (znaleziony) {
        const siatka = document.createElement("div");
        siatka.className = "asystent-opiekunowie";
        siatka.setAttribute("role", "group");
        siatka.setAttribute("aria-label", "Szybki wybór opiekuna");
        for (const definicja of definicje) {
          const przycisk = document.createElement("button");
          przycisk.type = "button";
          przycisk.textContent = definicja.nazwa;
          przycisk.dataset.opiekun = definicja.klucz;
          przycisk.style.setProperty("--asystent-kolor-opiekuna", definicja.kolor);
          przycisk.addEventListener("click", () => wybierz(definicja.klucz));
          siatka.append(przycisk);
        }
        // Etykieta i Chosen pozostają nad skrótami, w dotychczasowej kolumnie.
        const etykieta = znaleziony.pole.closest("label");
        let kotwica = etykieta || znaleziony.pole;
        if (kotwica.nextElementSibling?.matches(".chosen-container,.select2-container")) kotwica = kotwica.nextElementSibling;
        kotwica.after(siatka);
        widok = { ...znaleziony, siatka };
      }
      if (konfiguracja?.wlaczone && location.pathname === "/cmr/wavepanel/szko.php" && !new URLSearchParams(location.search).has("show")) {
        oczekujacyKlucz = ostatniWybor;
        if (widok && ostatniWybor) wybierz(ostatniWybor);
      }
    } else Object.assign(widok, znaleziony);
    odswiezOznaczenia();
    obserwuj();
  }
  function obsluzZmiane(zdarzenie) {
    if (zdarzenie.target !== widok?.pole) return;
    if (!zmianaSkrotu) anuluj();
    odswiezOznaczenia();
  }
  function czyAktualne(numer, biezacy) {
    return numer === rewizja && konfiguracja?.wlaczone && widok === biezacy && biezacy.pole.isConnected &&
      rozpoznaj()?.pole === biezacy.pole;
  }
  async function poczekaj(numer, biezacy) {
    const koniec = Date.now() + 10000;
    let spokojOd = Date.now();
    let poprzedniaLiczba = liczbaUruchomien;
    while (czyAktualne(numer, biezacy) && Date.now() < koniec) {
      if (biblioteka?.active || biezacy.szukaj.matches(":disabled,[aria-busy='true']") || poprzedniaLiczba !== liczbaUruchomien) spokojOd = Date.now();
      poprzedniaLiczba = liczbaUruchomien;
      if (Date.now() - spokojOd >= 100) return true;
      await new Promise(zakoncz => setTimeout(zakoncz, 25));
    }
    return false;
  }
  function wybierz(klucz) {
    anuluj();
    oczekujacyKlucz = klucz;
    const numer = rewizja;
    const biezacy = widok;
    termin = setTimeout(() => { void wykonaj(klucz, numer, biezacy); }, 150);
  }
  async function wykonaj(klucz, numer, biezacy) {
    try {
      if (!biezacy || !await poczekaj(numer, biezacy)) return;
      const opcja = opcjaDla(biezacy.pole, klucz);
      if (!opcja) { odswiezOznaczenia(); return; }
      const liczbaPrzedZmiana = liczbaWyszukiwan;
      if (biezacy.pole.value !== opcja.value) {
        zmianaSkrotu = true;
        try {
          biezacy.pole.value = opcja.value;
          biblioteka?.(biezacy.pole).trigger("chosen:updated");
          biezacy.pole.dispatchEvent(new Event("input", { bubbles: true }));
          biezacy.pole.dispatchEvent(new Event("change", { bubbles: true }));
        } finally { zmianaSkrotu = false; }
      }
      odswiezOznaczenia();
      if (!await poczekaj(numer, biezacy) || biezacy.pole.value !== opcja.value || opcjaDla(biezacy.pole, klucz) !== opcja ||
          !biezacy.szukaj.isConnected || biezacy.szukaj.matches(":disabled")) return;
      // Zmiana może już uruchamiać wyszukiwanie CRM; nie uruchamiamy go ponownie.
      if (liczbaWyszukiwan === liczbaPrzedZmiana) {
        zmianaSkrotu = true;
        try { biezacy.szukaj.click(); } finally { zmianaSkrotu = false; }
      }
    } catch { /* Błąd kontrolki nie może uruchomić wyszukiwania dla innej osoby. */ }
    finally { if (numer === rewizja) oczekujacyKlucz = undefined; }
  }
  function zaplanujPodlaczenie() {
    if (zaplanowano) return;
    zaplanowano = true;
    queueMicrotask(podlacz);
  }
  const obserwator = new MutationObserver(zmiany => {
    if (zmiany.some(zmiana => !zmiana.target.closest?.(".asystent-opiekunowie"))) zaplanujPodlaczenie();
  });
  document.addEventListener("change", obsluzZmiane, true);
  document.addEventListener("submit", zdarzenie => {
    if (zdarzenie.target === widok?.formularz) {
      liczbaUruchomien++;
      liczbaWyszukiwan++;
      if (!zmianaSkrotu) anuluj();
    }
  }, true);
  document.addEventListener("click", zdarzenie => {
    if (widok && (widok.szukaj === zdarzenie.target || widok.szukaj.contains(zdarzenie.target))) {
      liczbaWyszukiwan++;
      if (!zmianaSkrotu) anuluj();
    }
    if (widok && (widok.czysc === zdarzenie.target || widok.czysc.contains(zdarzenie.target))) {
      anuluj();
      setTimeout(odswiezOznaczenia, 0);
    }
  }, true);
  document.addEventListener("reset", zdarzenie => {
    if (zdarzenie.target === widok?.formularz) { anuluj(); setTimeout(odswiezOznaczenia, 0); }
  }, true);
  document.addEventListener("asystent-opiekunowie-konfiguracja", zdarzenie => {
    if (typeof zdarzenie.detail !== "string" || zdarzenie.detail.length > 2048) return;
    try {
      const zapis = JSON.parse(zdarzenie.detail);
      if (typeof zapis?.wlaczone !== "boolean" || !definicje.every(definicja => typeof zapis.mapowanie?.[definicja.klucz] === "string" && zapis.mapowanie[definicja.klucz].length <= 160)) return;
      konfiguracja = zapis;
      anuluj();
      podlacz();
    } catch { /* Pomijamy niepoprawną konfigurację. */ }
  });
  addEventListener("popstate", podlacz);
  addEventListener("pageshow", podlacz);
  addEventListener("pagehide", () => { anuluj(); obserwator.disconnect(); });
  document.addEventListener("DOMContentLoaded", podlacz);
  document.addEventListener("focusin", zaplanujPodlaczenie);
  globalThis.AsystentOpiekunowieCRM = { podlacz };
  document.dispatchEvent(new Event("asystent-opiekunowie-gotowi"));
})();
