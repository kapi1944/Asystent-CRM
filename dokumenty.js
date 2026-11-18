(() => {
  "use strict";
  const rodzaje = [ { klucz: "lista", nazwa: "Lista obecności" }, { klucz: "ankieta", nazwa: "Ankieta" }, { klucz: "karta", nazwa: "Karta na drzwi" } ];
  function utworzAdapterDrukow(dostepny) {
    const akcje = new Map();
    return {
      przypisz(klucz, kontrolka) { if (kontrolka) akcje.set(klucz, kontrolka); else akcje.delete(klucz); },
      wyczysc() { akcje.clear(); },
      wykonajStan(klucz) {
        const kontrolka = akcje.get(klucz);
        if (!kontrolka || !dostepny(kontrolka)) return { kod: "DOCUMENT_ACTION_FAILED", komunikat: "niedostępna — brak potwierdzonej akcji CRM" };
        try { kontrolka.click(); return { kod: "DOCUMENT_ACTION_CALLED", komunikat: "wywołano akcję CRM — sprawdź dokument" }; }
        catch { return { kod: "DOCUMENT_ACTION_FAILED", komunikat: "błąd akcji CRM" }; }
      },
      wykonaj(klucz) { return this.wykonajStan(klucz).komunikat; },
      wszystkie(pozycja) { return rodzaje.map(rodzaj => rodzaj.nazwa + " — " + this.wykonaj(rodzaj.klucz + ":" + pozycja)); }
    };
  }
  function uruchomDokumenty(cien) {
    const asystent = globalThis.AsystentCRM;
    const element = nazwa => cien.getElementById(nazwa);
    const przypisane = new Map();
    const ukryte = new Set();
    let pasek = null;
    let kontener = null;
    let tabela = null;
    let pozycja = "gora";
    let wzorce = null;
    const podpis = kontrolka => JSON.stringify([kontrolka.tagName, kontrolka.type, kontrolka.textContent.trim(), kontrolka.getAttribute("href"), kontrolka.getAttribute("onclick"), kontrolka.closest("form")?.getAttribute("action")]);
    const dostepny = kontrolka => kontrolka?.isConnected && !kontrolka.disabled && kontrolka.getAttribute("aria-disabled") !== "true" &&
      (ukryte.has(kontrolka) ? kontrolka.hidden && asystent.widoczny(kontrolka.parentElement) : asystent.widoczny(kontrolka));
    const adapter = utworzAdapterDrukow(dostepny);
    function status(kod, tekst) {
      const wynik = asystent.statusOperacji(kod, { komunikat: tekst, kontekst: { operacja: "druki" } }, "status-drukow");
      if (pasek) asystent.pokazStatus(pasek.querySelector('[role="status"]'), wynik);
    }
    function wykonajDruk(rodzaj, klucz) {
      const wynik = adapter.wykonajStan(klucz);
      status(wynik.kod, rodzaj.nazwa + " — " + wynik.komunikat);
    }
    function usunPasek() {
      for (const kontrolka of ukryte) { kontrolka.hidden = false; delete kontrolka.dataset.asystentDrukOryginal; }
      ukryte.clear(); pasek?.remove(); pasek = null;
    }
    function wybierzPozycje(wartosc) {
      pozycja = wartosc;
      if (pasek) for (const kierunek of ["gora", "dol"]) pasek.querySelector("#logo-" + kierunek).setAttribute("aria-pressed", String(kierunek === pozycja));
    }
    void chrome.storage.local.get(["asystentPozycjaLogo"]).then(zapis => wybierzPozycje(zapis.asystentPozycjaLogo === "dol" ? "dol" : "gora")).catch(() => status("STORAGE_FAILED", "Pamięć pozycji logo niedostępna."));
    function zamontujPasek() {
      usunPasek();
      const kontrolki = rodzaje.map(rodzaj => przypisane.get(rodzaj.klucz));
      if (kontrolki.some(kontrolka => !kontrolka || !asystent.widoczny(kontrolka)) || new Set(kontrolki).size !== 3) return;
      kontener = kontrolki[0].parentElement;
      while (kontener && !kontrolki.every(kontrolka => kontener.contains(kontrolka))) kontener = kontener.parentElement;
      // Relacja musi wynikać z bieżącego DOM, nie z nazwy ani domniemanego endpointu.
      const tabele = asystent.znajdzTabele().filter(opis => {
        const nazwy = opis.kolumny.map(asystent.normalizujTekst);
        return nazwy.includes("imię i nazwisko") || (nazwy.includes("imię") && nazwy.includes("nazwisko"));
      });
      tabela = tabele.find(opis => opis.tabela.nextElementSibling === kontener)?.tabela;
      const wszystkie = kontener ? [...kontener.querySelectorAll('button,a[href],input[type="button"],input[type="submit"]')].filter(asystent.widoczny) : [];
      if (!tabela || !kontener || [document.body, document.documentElement].includes(kontener) ||
          new Set(przypisane.values()).size !== przypisane.size ||
          [...przypisane.values()].some(kontrolka => !kontener.contains(kontrolka) || !asystent.widoczny(kontrolka)) ||
          wszystkie.some(kontrolka => ![...przypisane.values()].includes(kontrolka))) {
        status("DOCUMENTS_REVIEW_REQUIRED", "Niepełne przypisania lub brak potwierdzonego paska bezpośrednio pod tabelą. Pozostawiono oryginały CRM."); return;
      }
      pasek = document.createElement("div");
      pasek.id = "asystent-crm-pasek-drukow";
      pasek.dataset.asystentDruki = "true";
      const styl = document.createElement("style");
      styl.textContent = '[data-asystent-druk-oryginal="true"]{display:none!important} #asystent-crm-pasek-drukow{margin:8px 0;max-width:540px} #asystent-crm-pasek-drukow .wiersz{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:5px 0} #asystent-crm-pasek-drukow button{font:inherit;padding:6px 12px;cursor:pointer} #asystent-crm-pasek-drukow [role=status]{white-space:pre-line}';
      pasek.append(styl);
      function przycisk(rodzic, tekst, akcja, identyfikator, wzor) {
        const kontrolka = document.createElement("button");
        kontrolka.type = "button"; kontrolka.textContent = tekst; kontrolka.id = identyfikator;
        kontrolka.className = wzor?.className || kontrolki[0].className;
        kontrolka.addEventListener("click", akcja); rodzic.append(kontrolka); return kontrolka;
      }
      for (const rodzaj of rodzaje) {
        const wiersz = document.createElement("div"); wiersz.className = "wiersz"; pasek.append(wiersz);
        przycisk(wiersz, rodzaj.nazwa, () => wykonajDruk(rodzaj, rodzaj.klucz), "druk-" + rodzaj.klucz, przypisane.get(rodzaj.klucz));
        przycisk(wiersz, "+ Logo", () => wykonajDruk(rodzaj, przypisane.has(rodzaj.klucz + ":" + pozycja) ? rodzaj.klucz + ":" + pozycja : rodzaj.klucz + ":logo"), "logo-" + rodzaj.klucz);
      }
      const pozycje = document.createElement("div"); pozycje.textContent = "Pozycja logo: "; pasek.append(pozycje);
      for (const kierunek of ["gora", "dol"]) przycisk(pozycje, kierunek === "gora" ? "GÓRA" : "DÓŁ", async () => {
        wybierzPozycje(kierunek);
        status("DOCUMENTS_REVIEW_REQUIRED", "Pozycja działa wyłącznie dla osobno potwierdzonych akcji. Ogólna akcja logo nie zmienia położenia.");
        try { await chrome.storage.local.set({ asystentPozycjaLogo: pozycja }); } catch { status("STORAGE_FAILED", "Nie udało się zapisać pozycji logo."); }
      }, "logo-" + kierunek);
      przycisk(pasek, "+ Dodaj logo do wszystkich", () => {
        const wyniki = rodzaje.map(rodzaj => ({ rodzaj, ...adapter.wykonajStan(przypisane.has(rodzaj.klucz + ":" + pozycja) ? rodzaj.klucz + ":" + pozycja : rodzaj.klucz + ":logo") }));
        status(wyniki.some(wynik => wynik.kod === "DOCUMENT_ACTION_FAILED") ? "DOCUMENT_ACTION_FAILED" : "DOCUMENT_ACTION_CALLED", wyniki.map(wynik => wynik.rodzaj.nazwa + " — " + wynik.komunikat).join("\n"));
      }, "logo-wszystkie");
      przycisk(pasek, "Generator programu szkolenia ↗", async () => {
        try { if (!(await chrome.runtime.sendMessage({ akcja: "otworzGeneratorProgramu" }))?.otwarto) throw new Error(); status("GENERATOR_OPENED", "Otwarto generator w nowej karcie."); }
        catch { status("GENERATOR_FAILED", "Nie udało się otworzyć generatora. Sprawdź rozszerzenie."); }
      }, "generator");
      const wynik = document.createElement("p"); wynik.setAttribute("role", "status"); wynik.setAttribute("aria-live", "polite"); pasek.append(wynik);
      kontener.append(pasek);
      // Proxy zachowuje oryginalnego rodzica i listenery CRM; ukrywamy tylko przejęte kontrolki.
      for (const kontrolka of new Set(przypisane.values())) { ukryte.add(kontrolka); kontrolka.dataset.asystentDrukOryginal = "true"; kontrolka.hidden = true; }
      wybierzPozycje(pozycja);
      wzorce = [...przypisane].every(([, kontrolka]) => kontrolka.hasAttribute("onclick") || (kontrolka.hasAttribute("href") && !["", "#"].includes(kontrolka.getAttribute("href")))) ?
        [...przypisane].map(([klucz, kontrolka]) => [klucz, podpis(kontrolka)]) : null;
      status("DOCUMENTS_READY", "Oryginalne akcje CRM obsługuje pasek pod tabelą. Położenie logo i karta z logo wymagają potwierdzenia w CRM.");
    }
    function odczytajKontrolki() {
      usunPasek(); adapter.wyczysc(); przypisane.clear();
      const kontrolki = [...document.querySelectorAll('button,a[href],input[type="button"],input[type="submit"]')].filter(kontrolka => asystent.widoczny(kontrolka) && !kontrolka.disabled);
      element("przypisania-drukow").replaceChildren();
      for (const rodzaj of rodzaje) for (const wariant of ["", ":logo", ":gora", ":dol"]) {
        const klucz = rodzaj.klucz + wariant;
        const etykieta = document.createElement("label");
        etykieta.textContent = rodzaj.nazwa + ({ "": "", ":logo": " + logo (pozycja niepotwierdzona)", ":gora": " + logo GÓRA", ":dol": " + logo DÓŁ" })[wariant];
        const wybor = document.createElement("select"); wybor.append(new Option("Brak potwierdzonej akcji", ""));
        kontrolki.forEach((kontrolka, indeks) => {
          const opcja = new Option((kontrolka.textContent.trim() || kontrolka.value || kontrolka.title || "Bez etykiety").slice(0, 140) + " · " + (indeks + 1), String(indeks));
          opcja.title = [kontrolka.tagName, kontrolka.getAttribute("href"), kontrolka.getAttribute("onclick"), kontrolka.form?.getAttribute("action")].filter(Boolean).join(" | ");
          wybor.append(opcja);
        });
        wybor.addEventListener("change", () => {
          usunPasek();
          const kontrolka = wybor.value === "" ? null : kontrolki[Number(wybor.value)]; adapter.przypisz(klucz, kontrolka);
          if (kontrolka) przypisane.set(klucz, kontrolka); else przypisane.delete(klucz);
          zamontujPasek();
        });
        etykieta.append(wybor); element("przypisania-drukow").append(etykieta);
      }
      status("DOCUMENTS_REVIEW_REQUIRED", "Przypisz wszystkie kontrolki rzeczywistego paska. Szczegóły akcji są w podpowiedziach opcji; nic nie zapisujemy ani nie rekonstruujemy.");
    }
    asystent.wyczyscAkcjeDrukow = () => { usunPasek(); adapter.wyczysc(); przypisane.clear(); wzorce = null; element("przypisania-drukow").replaceChildren(); };
    asystent.odswiezPasekDrukow = () => {
      if (pasek && (!pasek.isConnected || tabela?.nextElementSibling !== kontener || [...przypisane.values()].some(kontrolka => !dostepny(kontrolka)) ||
        [...kontener.querySelectorAll('button,a[href],input[type="button"],input[type="submit"]')].some(kontrolka => !pasek.contains(kontrolka) && !ukryte.has(kontrolka) && asystent.widoczny(kontrolka)))) {
        const poprzednie = wzorce;
        asystent.wyczyscAkcjeDrukow(); wzorce = poprzednie; status("DOCUMENTS_REVIEW_REQUIRED", "CRM zmienił pasek. Przywrócono oryginały; niezgodne akcje wymagają ponownego potwierdzenia.");
      }
      if (!pasek && wzorce) {
        const kontrolki = [...document.querySelectorAll('button,a[href],input[type="button"],input[type="submit"]')].filter(asystent.widoczny);
        const nowe = wzorce.map(([klucz, wzor]) => [klucz, kontrolki.filter(kontrolka => podpis(kontrolka) === wzor)]);
        if (nowe.every(([, pasujace]) => pasujace.length === 1)) {
          for (const [klucz, pasujace] of nowe) { przypisane.set(klucz, pasujace[0]); adapter.przypisz(klucz, pasujace[0]); }
          zamontujPasek();
          if (!pasek) wzorce = null;
        }
      }
    };
    element("odswiez-akcje").addEventListener("click", odczytajKontrolki);
  }
  const eksport = { rodzajeDrukow: rodzaje, utworzAdapterDrukow, uruchomDokumenty };
  if (typeof module !== "undefined") module.exports = eksport;
  else Object.assign(globalThis.AsystentCRM, eksport);
})();
