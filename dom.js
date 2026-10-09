(() => {
  "use strict";
  const { normalizujTekst, parsujListe } = globalThis.AsystentCRM;

  function widoczny(element) {
    return element.isConnected && !element.closest('[hidden], [aria-hidden="true"]') && element.getClientRects().length > 0;
  }

  function odczytajKomorke(komorka) {
    const pola = [...komorka.querySelectorAll("input, textarea, select")].filter(pole => !["hidden", "checkbox", "radio", "button", "submit"].includes(pole.type));
    if (pola.length > 1) throw new Error("Komórka zawiera kilka pól. Nie można jednoznacznie odczytać nazwiska.");
    return (pola.length ? pola[0].value : komorka.textContent).trim();
  }

  function znajdzTabele() {
    return [...document.querySelectorAll("table")].filter(widoczny).map(tabela => {
      const wiersze = [...tabela.rows].filter(wiersz => wiersz.closest("table") === tabela && widoczny(wiersz));
      const pierwszy = wiersze[0];
      const etykiety = pierwszy ? [...pierwszy.cells].map(komorka => normalizujNaglowek(komorka.textContent)) : [];
      const naglowek = wiersze.find(wiersz => wiersz.closest("thead")) ?? (pierwszy?.querySelector("th") ||
        etykiety.includes("imię") && etykiety.includes("nazwisko") && !pierwszy.querySelector("input,select,textarea") ? pierwszy : null);
      const kolumny = naglowek ? [...naglowek.cells].map(komorka => komorka.textContent.trim()) : Array.from({ length: wiersze[0]?.cells.length ?? 0 }, (_, indeks) => `Kolumna ${indeks + 1}`);
      return { tabela, naglowek, kolumny, wiersze: wiersze.filter(wiersz => wiersz !== naglowek && !wiersz.closest("thead, tfoot")) };
    }).filter(opis => opis.kolumny.length > 0);
  }

  function normalizujNaglowek(tekst) {
    return normalizujTekst(tekst).replace(/^\*+\s*/, "").replace(/\s*[:.]$/, "").trim();
  }

  function rozpoznajTabeleDodajWielu(tabele = znajdzTabele()) {
    const pasujace = tabele.filter(opis => {
      const formularz = opis.tabela.closest("form");
      const kontekst = location.pathname.endsWith("/klient_os_adm_all.php") ||
        [...(formularz?.querySelectorAll("h1,h2,legend") || [])].some(naglowek => normalizujTekst(naglowek.textContent) === "dodaj wielu");
      const kolumny = opis.kolumny.map(normalizujNaglowek);
      const polaCharakterystyczne = ["stanowisko", "kierownik", "telefon 1", "telefon 2", "e-mail", "wiersze"];
      const strukturaFormularza = polaCharakterystyczne.filter(nazwa => kolumny.includes(nazwa)).length >= 3 &&
        ["imię", "nazwisko"].every(nazwa => opis.wiersze.some(wiersz => {
          const komorka = wiersz.cells[kolumny.indexOf(nazwa)];
          const pola = [...(komorka?.querySelectorAll("input,textarea,select") || [])]
            .filter(pole => widoczny(pole) && !["hidden", "checkbox", "radio", "button", "submit"].includes(pole.type));
          return pola.length === 1;
        }));
      return formularz && (kontekst || strukturaFormularza) && kolumny.filter(nazwa => nazwa === "imię").length === 1 &&
        kolumny.filter(nazwa => nazwa === "nazwisko").length === 1;
    });
    return pasujace.length === 1 ? pasujace[0] : null;
  }

  function rozpoznajPrzyciskDodaj(tabela) {
    const formularz = tabela?.closest("form");
    if (!formularz) return null;
    const przyciski = [...formularz.querySelectorAll('a.add[title="Dodaj wiersz"],button[type="button"],input[type="button"]')]
      .filter(przycisk => widoczny(przycisk) && !przycisk.disabled &&
        (!przycisk.closest("table") || przycisk.closest("table") === tabela) &&
        (przycisk.matches('a.add[title="Dodaj wiersz"]') || normalizujTekst(przycisk.textContent || przycisk.value) === "dodaj"));
    return przyciski.length === 1 ? przyciski[0] : null;
  }

  function odczytajUczestnikow(opis, kolumnaNazwy, kolumnaNazwiska = -1, pozwolPusta = false) {
    if (!widoczny(opis.tabela)) throw new Error("Wybrana tabela nie jest już dostępna. Wybierz ją ponownie.");
    const formularz = formularzDodajWielu();
    if (formularz?.tabela !== opis.tabela && (opis.tabela.tHead?.rows.length > 1 || (opis.naglowek && [...opis.naglowek.cells].some(komorka => komorka.colSpan !== 1 || komorka.rowSpan !== 1)))) throw new Error("Tabela ma wielopoziomowy lub scalony nagłówek. Wymaga osobnego adaptera CRM.");
    const osoby = [];
    opis.wiersze.forEach((wiersz, indeks) => {
      if ([...wiersz.cells].some(komorka => komorka.colSpan !== 1 || komorka.rowSpan !== 1)) throw new Error(`Wiersz ${indeks + 1} ma scalone komórki. Odczyt został wstrzymany.`);
      if (!wiersz.cells[kolumnaNazwy] || (kolumnaNazwiska >= 0 && !wiersz.cells[kolumnaNazwiska])) throw new Error(`Wiersz ${indeks + 1} ma inną liczbę kolumn.`);
      const imie = wiersz.cells[kolumnaNazwy].querySelector("input")?.value ?? wiersz.cells[kolumnaNazwy].textContent.trim();
      const komorkaNazwiska = wiersz.cells[kolumnaNazwiska];
      const nazwisko = komorkaNazwiska?.querySelector("input")?.value ?? komorkaNazwiska?.textContent;
      if (globalThis.AsystentCRM.rodzajUczestnika(imie, nazwisko) === "pusty-uczestnik") return;
      const nazwa = [odczytajKomorke(wiersz.cells[kolumnaNazwy]), kolumnaNazwiska >= 0 ? odczytajKomorke(wiersz.cells[kolumnaNazwiska]) : ""].join(" ").trim();
      if (!nazwa) return;
      const wynik = parsujListe(nazwa);
      if (wynik.bledy.length || wynik.osoby.length !== 1) throw new Error(`Wiersz CRM ${indeks + 1}: nie udało się jednoznacznie odczytać imienia i nazwiska. Sprawdź kolumny.`);
      osoby.push({ ...wynik.osoby[0], ...(kolumnaNazwiska >= 0 ? {
        firstName: globalThis.AsystentCRM.normalizujNazwe(odczytajKomorke(wiersz.cells[kolumnaNazwy])), lastName: globalThis.AsystentCRM.normalizujNazwe(odczytajKomorke(wiersz.cells[kolumnaNazwiska])),
        orientacja: "FIRST_LAST", kolejnoscPotwierdzona: true
      } : {}), element: wiersz });
    });
    if (!osoby.length && !pozwolPusta) throw new Error("Wybrana tabela nie zawiera rozpoznawalnych uczestników.");
    if (osoby.length > 500) throw new Error("Limit bezpieczeństwa: 500 uczestników.");
    return osoby;
  }

  function opiszPole(pole) {
    const etykiety = [...(pole.labels ?? [])].map(etykieta => etykieta.textContent.trim());
    const wskazane = (pole.getAttribute("aria-labelledby") ?? "").split(/\s+/).filter(Boolean).map(identyfikator => document.getElementById(identyfikator)?.textContent.trim() ?? "");
    const opis = [...etykiety, ...wskazane, pole.getAttribute("aria-label") ?? ""].filter(Boolean);
    const kontener = pole.parentElement;
    const tekstKontenera = kontener && kontener.querySelectorAll("input, textarea, select").length === 1 ? kontener.textContent.trim().slice(0, 150) : "";
    return { pole, opis, identyfikator: pole.id, nazwa: pole.name, tekstKontenera,
      etykieta: opis.join(" / ") || pole.name || pole.id || tekstKontenera || `${pole.tagName.toLowerCase()} (${pole.type || "tekst"})` };
  }

  function znajdzPola() {
    return [...document.querySelectorAll("input, textarea, select")].filter(pole => widoczny(pole) && !pole.disabled && !pole.readOnly &&
      !["hidden", "password", "file", "button", "submit", "reset", "image"].includes(pole.type)).map(opiszPole);
  }

  function ocenPole(opis, okreslenia) {
    const oczysc = tekst => normalizujTekst(tekst).replace(/[\s:*]+$/g, "");
    const pasuje = tekst => okreslenia.some(okreslenie => oczysc(tekst) === oczysc(okreslenie));
    if (opis.opis.some(pasuje)) return 100;
    if (pasuje(opis.identyfikator) || pasuje(opis.nazwa)) return 80;
    if (pasuje(opis.tekstKontenera)) return 60;
    return 0;
  }

  function przygotujWartosc(pole, wartosc) {
    if (!widoczny(pole) || pole.disabled || pole.readOnly) throw new Error("Pole jest już niedostępne.");
    if (pole.type === "checkbox") {
      if (!["Tak", "Nie"].includes(wartosc)) throw new Error("Checkbox wymaga wartości Tak/Nie.");
      return wartosc === "Tak";
    }
    if (pole.type === "radio") {
      const etykiety = [...(pole.labels ?? [])].map(etykieta => normalizujTekst(etykieta.textContent));
      if (normalizujTekst(pole.value) !== normalizujTekst(wartosc) && !etykiety.includes(normalizujTekst(wartosc))) throw new Error("Wartość nie odpowiada wybranej opcji radio.");
      return true;
    }
    if (pole.tagName === "SELECT") {
      const opcje = [...pole.options].filter(opcja => !opcja.disabled && (normalizujTekst(opcja.textContent) === normalizujTekst(wartosc) || normalizujTekst(opcja.value) === normalizujTekst(wartosc)));
      if (opcje.length !== 1) throw new Error("Brak jednoznacznej opcji na liście wyboru.");
      return opcje[0].value;
    }
    const probne = pole.cloneNode(false);
    probne.value = wartosc;
    if (probne.value !== wartosc || !probne.checkValidity()) throw new Error("Wartość nie spełnia formatu lub ograniczeń pola.");
    return wartosc;
  }

  function wpiszWartosc(pole, wartosc) {
    const wlasciwosc = ["checkbox", "radio"].includes(pole.type) ? "checked" : "value";
    const prototyp = pole.tagName === "SELECT" ? HTMLSelectElement.prototype : pole.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototyp, wlasciwosc).set.call(pole, wartosc);
    polaUstawiane.add(pole);
    try {
      // Pola tekstowe Dodaj wielu są odczytywane bezpośrednio przez CRM, bez eventów.
      const poleDodajWielu = pole.type === "text" && location.pathname.endsWith("/klient_os_adm_all.php") &&
        pole.closest("form#forma table#tab_zak") && Object.values(polaDodajWielu).some(selektor => pole.matches(selektor));
      if (!poleDodajWielu) {
        pole.dispatchEvent(new Event("input", { bubbles: true }));
        pole.dispatchEvent(new Event("change", { bubbles: true }));
      }
    } finally { polaUstawiane.delete(pole); }
    const komorka = kontenerAutofillu(pole);
    pole.dataset.asystentAuto = "true";
    komorka?.classList.add("asystent-crm-autofill-komorka");
  }

  const polaUstawiane = new WeakSet();
  const kontenerAutofillu = pole => pole.closest("td") || (pole.parentElement?.querySelectorAll("input, textarea, select").length === 1 ? pole.parentElement : pole);
  function usunAutofill(zdarzenie) {
    const pole = zdarzenie.target;
    if (polaUstawiane.has(pole) || !pole.dataset?.asystentAuto) return;
    delete pole.dataset.asystentAuto;
    const komorka = kontenerAutofillu(pole);
    if (!komorka?.querySelector('[data-asystent-auto="true"]')) komorka?.classList.remove("asystent-crm-autofill-komorka");
  }
  document.addEventListener("input", usunAutofill);
  document.addEventListener("change", usunAutofill);

  // Selektory potwierdzone w DOM formularza Dodaj wielu CRM.
  const polaDodajWielu = { firstName: 'input[name="params[imie][]"]', lastName: 'input[name="params[nazwisko][]"]',
    rola: 'input[name="params[sta][]"]', kierownik: 'input[name="params[kie][]"][type="checkbox"]',
    telefon: 'input[name="params[tel1][]"]', telefon2: 'input[name="params[tel2][]"]', email: 'input[name="params[mail][]"]' };
  function formularzDodajWielu() {
    if (!location.pathname.endsWith("/klient_os_adm_all.php")) return null;
    const tabele = [...document.querySelectorAll("form#forma table#tab_zak")].filter(widoczny);
    if (tabele.length !== 1) return null;
    const tabela = tabele[0];
    const wiersze = znajdzTabele().find(opis => opis.tabela === tabela)?.wiersze || [];
    const rekordy = wiersze.map(wiersz => ({ wiersz, pola: Object.fromEntries(Object.entries(polaDodajWielu).map(([nazwa, selektor]) => {
      const pola = wiersz.querySelectorAll(selektor);
      return [nazwa, pola.length === 1 && widoczny(pola[0]) && !pola[0].disabled && !pola[0].readOnly ? pola[0] : null];
    })) }));
    if (!rekordy.length || rekordy.some(rekord => Object.values(rekord.pola).some(pole => !pole))) return null;
    const przyciski = [...tabela.querySelectorAll('a.add[title="Dodaj wiersz"]')].filter(widoczny);
    return { tabela, rekordy, przycisk: przyciski.length === 1 ? przyciski[0] : null };
  }

  const oczekiwaniaWierszy = new Set();
  function sprawdzOczekiwaniaWierszy() { [...oczekiwaniaWierszy].forEach(sprawdz => sprawdz()); }
  function czekajNaWiersz(kontekst, limit = 5000) {
    return new Promise((rozwiaz, odrzuc) => {
      const zakoncz = (blad, rekord) => { clearTimeout(zegar); oczekiwaniaWierszy.delete(sprawdz); blad ? odrzuc(blad) : rozwiaz(rekord); };
      const sprawdz = () => {
        const aktualny = formularzDodajWielu();
        if (!aktualny || aktualny.tabela !== kontekst.tabela) return zakoncz(new Error("Nie znaleziono formularza uczestników na tej stronie."));
        const nowe = aktualny.rekordy.filter(rekord => !kontekst.rekordy.some(stary => stary.wiersz === rekord.wiersz));
        if (nowe.length === 1) zakoncz(null, nowe[0]);
        else if (nowe.length > 1) zakoncz(new Error("CRM nie utworzył nowego wiersza uczestnika."));
      };
      const zegar = setTimeout(() => zakoncz(new Error("CRM nie utworzył nowego wiersza uczestnika.")), limit);
      oczekiwaniaWierszy.add(sprawdz);
      try { kontekst.przycisk.click(); sprawdz(); } catch (blad) { zakoncz(blad); }
    });
  }

  async function wstawPustegoUczestnika(ustawienia, limit) {
    const kontekst = formularzDodajWielu();
    if (!kontekst) throw new Error("Nie znaleziono formularza uczestników na tej stronie.");
    const dane = globalThis.AsystentCRM.domyslneUczestnika(ustawienia, "pusty-uczestnik");
    const wolny = rekord => globalThis.AsystentCRM.rodzajUczestnika(rekord.pola.firstName.value, rekord.pola.lastName.value) === "pusty-formularz" &&
      Object.entries(rekord.pola).every(([nazwa, pole]) => pole.type === "checkbox" ? !pole.checked : pole.value === "" ||
        (pole.dataset.asystentAuto === "true" && pole.value === dane[nazwa]));
    let rekord = kontekst.rekordy.find(rekord => wolny(rekord) && Object.values(rekord.pola).every(pole => pole.type === "checkbox" ? !pole.checked : pole.value === "")) || kontekst.rekordy.find(wolny);
    const nowy = !rekord;
    if (!rekord) {
      if (!kontekst.przycisk) throw new Error("CRM nie utworzył nowego wiersza uczestnika.");
      rekord = await czekajNaWiersz(kontekst, limit);
      if (!wolny(rekord)) throw new Error("Nowy wiersz zawiera dane. Wstawianie zostało wstrzymane.");
    }
    const przypisania = Object.entries(rekord.pola).map(([nazwa, pole]) => ({ pole, wartosc: przygotujWartosc(pole, nazwa === "kierownik" ? "Nie" : dane[nazwa]) }));
    // Przygotowanie i natywny setter zachowują surową pojedynczą spację.
    rekord.wiersz.dataset.asystentZrodlo = dane.zrodlo;
    przypisania.forEach(({ pole, wartosc }) => {
      if ((pole.type === "checkbox" ? pole.checked : pole.value) !== wartosc) wpiszWartosc(pole, wartosc);
    });
    if (przypisania.some(({ pole, wartosc }) => !pole.isConnected || (pole.type === "checkbox" ? pole.checked : pole.value) !== wartosc)) throw new Error("CRM zmienił wpisane pola. Sprawdź wiersz uczestnika.");
    return nowy;
  }
  Object.assign(globalThis.AsystentCRM, { formularzDodajWielu, wstawPustegoUczestnika, sprawdzOczekiwaniaWierszy });

  function przyciskiDodawania() {
    const potwierdzony = formularzDodajWielu()?.przycisk;
    return [...(potwierdzony ? [potwierdzony] : []), ...document.querySelectorAll('button, input[type=button], input[type=submit]')].filter(przycisk =>
      przycisk === potwierdzony ||
      widoczny(przycisk) && !przycisk.disabled && normalizujTekst(przycisk.textContent || przycisk.value) === "dodaj");
  }

  function przygotujWierszImportu(wiersz, kolumnaImienia, kolumnaNazwiska, osoba, domyslne, kolumny) {
    if (osoba.orientacja === "AMBIGUOUS" || !osoba.kolejnoscPotwierdzona || !osoba.firstName || !osoba.lastName) throw new Error("Najpierw rozstrzygnij kolejność imienia i nazwiska.");
    const potwierdzony = formularzDodajWielu()?.rekordy.find(rekord => rekord.wiersz === wiersz);
    if (potwierdzony) {
      const dane = { ...domyslne, firstName: osoba.firstName, lastName: osoba.lastName, email: osoba.email || domyslne.email };
      return Object.entries(potwierdzony.pola).filter(([nazwa]) => nazwa !== "kierownik")
        .map(([nazwa, pole]) => ({ pole, wartosc: przygotujWartosc(pole, dane[nazwa]) }));
    }
    const przypisania = [[kolumnaImienia, osoba.firstName], [kolumnaNazwiska, osoba.lastName]];
    const pozostale = [ [["stan", "rola", "stan/rola", "stanowisko"], domyslne.rola], [["telefon", "telefon 1"], domyslne.telefon],
      [["telefon 2", "telefon2"], domyslne.telefon2], [["e-mail", "email"], osoba.email || domyslne.email] ];
    pozostale.forEach(([etykiety, wartosc]) => {
      const pasujace = kolumny.map((nazwa, indeks) => etykiety.includes(normalizujNaglowek(nazwa)) ? indeks : -1).filter(indeks => indeks >= 0);
      if (pasujace.length !== 1) throw new Error(`Brak jednoznacznej kolumny ${etykiety[0]}. Sprawdź nagłówki CRM.`);
      przypisania.push([pasujace[0], wartosc]);
    });
    const uzyte = new Set();
    return przypisania.map(([indeks, wartosc]) => {
      const pola = [...(wiersz.cells[indeks]?.querySelectorAll("input, select, textarea") ?? [])].filter(pole => widoczny(pole) && pole.type !== "hidden");
      if (pola.length !== 1 || uzyte.has(pola[0])) throw new Error("Brak jednoznacznego pola uczestnika. Sprawdź kolumny CRM.");
      uzyte.add(pola[0]);
      return { pole: pola[0], wartosc: przygotujWartosc(pola[0], wartosc) };
    });
  }

  async function dodajWierszImportu(tabela, przycisk, anulowano, limit = 5000) {
    if (!widoczny(tabela) || !widoczny(przycisk) || przycisk.disabled || !przyciskiDodawania().includes(przycisk)) throw new Error("Potwierdzony przycisk Dodaj lub tabela jest niedostępna.");
    const poprzednie = [...tabela.rows];
    return new Promise((rozwiaz, odrzuc) => {
      let zegar;
      const zakoncz = (blad, wiersz) => { oczekiwaniaWierszy.delete(sprawdz); clearTimeout(zegar); blad ? odrzuc(blad) : rozwiaz(wiersz); };
      const sprawdz = () => {
        if (anulowano()) return zakoncz(new Error("Anulowano import."));
        if (!widoczny(tabela)) return zakoncz(new Error("Tabela CRM została wymieniona. Sprawdź wynik przed ponowieniem."));
        const nowe = [...tabela.rows].filter(wiersz => !poprzednie.includes(wiersz));
        if (tabela.rows.length === poprzednie.length + 1 && nowe.length === 1 && widoczny(nowe[0])) zakoncz(null, nowe[0]);
        else if (nowe.length) zakoncz(new Error("Nieoczekiwana zmiana wierszy CRM. Sprawdź tabelę."));
      };
      oczekiwaniaWierszy.add(sprawdz);
      zegar = setTimeout(() => zakoncz(new Error(anulowano() ? "Anulowano import. Sprawdź ostatni wiersz CRM." : "Timeout: CRM nie potwierdził dodania wiersza. Sprawdź tabelę przed ponowieniem.")), limit);
      try { przycisk.click(); sprawdz(); } catch (blad) { zakoncz(blad); }
    });
  }

  Object.assign(globalThis.AsystentCRM, { przyciskiDodawania, przygotujWierszImportu, dodajWierszImportu });
  const celeNawigacji = ["Strona główna", "Dodaj nowego klienta", "Zweryfikuj NIP odbiorcy", "Dodaj szkolenie – Z", "Dodaj nowe szkolenie"];
  function znajdzNawigacje() {
    return celeNawigacji.map(etykieta => {
      const pasujace = [...document.querySelectorAll("a[href]")].filter(odnosnik => {
        if (!widoczny(odnosnik) || normalizujTekst(odnosnik.textContent) !== normalizujTekst(etykieta)) return false;
        const adres = new URL(odnosnik.href, location.href);
        return adres.origin === "https://crm-semper.pl" && adres.pathname.startsWith("/cmr/wavepanel/") && !adres.username && !adres.password;
      });
      return { etykieta, odnosnik: pasujace.length === 1 ? pasujace[0] : null, liczba: pasujace.length };
    });
  }

  Object.assign(globalThis.AsystentCRM, { widoczny, znajdzTabele, normalizujNaglowek, rozpoznajTabeleDodajWielu, rozpoznajPrzyciskDodaj, odczytajUczestnikow, znajdzPola, ocenPole, przygotujWartosc, wpiszWartosc, znajdzNawigacje });
})();
