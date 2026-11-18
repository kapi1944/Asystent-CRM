(() => {
  "use strict";
  const asystent = globalThis.AsystentCRM;
  const normalizuj = tekst => String(tekst ?? "").normalize("NFC").trim().replace(/\s+/g, " ").replace(/[:*]+$/, "").trim().toLocaleLowerCase("pl-PL");
  const slownik = new Map([
    ...asystent.polaZgloszenia.flatMap(pole => [pole.etykieta, ...pole.okreslenia]),
    "Imię", "Nazwisko", "Klient", "Uczestnicy", "Lista uczestników", "Lista klientów", "Lista szkoleń",
    "Opcje", "Hotel", "Firma / Odbiorca", "Stan.", "Kier.", "Mat.", "Kontakt", "Status",
    "Strona główna", "Dodaj nowego klienta", "Zweryfikuj NIP odbiorcy", "Dodaj szkolenie – Z", "Dodaj nowe szkolenie",
    "Dodaj", "Szukaj", "Zapisz", "Anuluj", "Edytuj", "Usuń", "Import", "Wyszukaj", "Wyszukiwanie szkolenia",
    "Tak", "Nie", "Typ", "Zgoda", "Otwarte", "Zamknięte", "Wybierz", "Pracownik", "Akcje",
    "Lista obecności", "Lista obecności + logo", "Ankieta", "Ankieta + logo", "Karta informacyjna", "Karta na drzwi", "Karta na drzwi + logo", "Dodaj wiersz"
  ].map(tekst => [normalizuj(tekst), tekst]));
  const tekstInterfejsu = tekst => slownik.get(normalizuj(tekst)) ?? "<REDACTED>";
  function maskujSciezke(sciezka) {
    const stale = new Set(["cmr", "wavepanel", "szkolenie", "szkolenia", "uczestnik", "uczestnicy", "klient", "klienci", "edycja", "dodaj", "lista", "import", "nip", "index.php"]);
    return sciezka.split("/").map(czesc => !czesc || stale.has(czesc.toLowerCase()) ? czesc : "<ID>").join("/");
  }
  function generujRaport(dokument, adres, obserwator = {}, stanOperacyjny = {}) {
    const oznaczenia = new Map();
    // To słownik redakcji, nie selektory ani potwierdzona mapa CRM.
    const techniczne = new Set(["id", "imie", "nazwisko", "imie_nazwisko", "firma", "klient", "nip", "email", "telefon", "ulica", "miasto", "kod", "typ", "termin_od", "termin_do", "tytul", "uwagi", "zgoda", "lista", "formularz", "form-control", "form-group", "form-label", "form-select", "form-check", "btn", "btn-primary", "btn-secondary", "btn-success", "btn-danger", "table", "table-striped", "table-bordered", "table-hover", "table-responsive", "active", "disabled", "hidden", "row", "col", "container", "nav", "navbar", "nav-link"]);
    const oznacz = wartosc => {
      if (!wartosc) return "";
      if (techniczne.has(wartosc)) return wartosc;
      if (!oznaczenia.has(wartosc)) oznaczenia.set(wartosc, `<ATRYBUT_${oznaczenia.size + 1}>`);
      return oznaczenia.get(wartosc);
    };
    const atrybuty = element => {
      const opis = { tagName: /^[A-Z]+$/.test(element.tagName) ? element.tagName : "<REDACTED>" };
      for (const nazwa of ["id", "name"]) opis[nazwa] = oznacz(element.getAttribute(nazwa));
      opis.class = [...element.classList].filter(klasa => !klasa.startsWith("asystent-crm-")).map(oznacz);
      for (const nazwa of ["type", "role"]) {
        const wartosc = element.getAttribute(nazwa);
        opis[nazwa] = ["text", "email", "tel", "number", "date", "checkbox", "radio", "submit", "button", "reset", "hidden", "password", "file", "search", "url", "navigation", "button", "link", "table", "row", "cell", "textbox", "combobox", "dialog"].includes(wartosc) ? wartosc : oznacz(wartosc);
      }
      for (const nazwa of ["aria-label", "placeholder"]) opis[nazwa] = element.hasAttribute(nazwa) ? tekstInterfejsu(element.getAttribute(nazwa)) : "";
      return opis;
    };
    const struktura = (element, glebokosc = 0) => ({ ...atrybuty(element),
      tekst: ["BUTTON", "A", "TH"].includes(element.tagName) ? tekstInterfejsu(element.textContent) : "<REDACTED>",
      liczbaDzieci: element.children.length,
      dzieci: glebokosc < 3 ? [...element.children].slice(0, 20).map(dziecko => struktura(dziecko, glebokosc + 1)) : []
    });
    const tekstEtykiety = etykieta => {
      const kopia = etykieta.cloneNode(true);
      kopia.querySelectorAll("input, textarea, select, button").forEach(pole => pole.remove());
      return tekstInterfejsu(kopia.textContent);
    };
    const kontrolki = korzen => [...korzen.querySelectorAll("input, textarea, select, button, a, [role=button]")].slice(0, 300).map(pole => ({
      ...atrybuty(pole),
      etykiety: [...(pole.labels ?? [])].map(etykieta => ({ tekst: tekstEtykiety(etykieta), pole: oznacz(pole.id), for: oznacz(etykieta.getAttribute("for")), relacja: etykieta.contains(pole) ? "zagnieżdżenie" : "for" })),
      tekst: ["BUTTON", "A"].includes(pole.tagName) ? tekstInterfejsu(pole.textContent) : "<REDACTED>",
      opcje: pole.tagName === "SELECT" ? [...pole.options].slice(0, 100).map((opcja, indeks) => ({ indeks, tekst: tekstInterfejsu(opcja.textContent) })) : undefined
    }));
    const opisyOdczytu = asystent.znajdzTabele();
    const tabele = [...dokument.querySelectorAll("table")].map((tabela, indeks) => {
      const opisOdczytu = opisyOdczytu.find(opis => opis.tabela === tabela);
      let odczyt = { adapter: "siatka-uczestnikow", wynik: "wymaga-mapowania", powod: "Brak jednoznacznych kolumn Imię i Nazwisko." };
      if (opisOdczytu?.mapowanie["imię"] >= 0 && opisOdczytu.mapowanie.nazwisko >= 0) {
        try {
          const osoby = asystent.odczytajUczestnikow(opisOdczytu, opisOdczytu.mapowanie["imię"], opisOdczytu.mapowanie.nazwisko, true);
          odczyt = { adapter: "siatka-uczestnikow", wynik: "odczytano", liczba: osoby.length, powod: "" };
        } catch (blad) {
          odczyt.wynik = opisOdczytu.bladSiatki ? "blad-siatki" : blad.wymagaMapowania ? "wymaga-mapowania" : "blad-danych";
          odczyt.powod = opisOdczytu.bladSiatki ? "Nakładające się komórki." : blad.wymagaMapowania ? "Brak lub scalenie komórek osoby." : "Nie udało się jednoznacznie odczytać rekordu.";
        }
      }
      odczyt.mapowanie = Object.fromEntries(Object.entries(opisOdczytu?.mapowanie || {}).map(([pole, indeks]) => [pole, indeks >= 0 ? indeks + 1 : null]));
      odczyt.naglowki = opisOdczytu?.kolumny.map(tekstInterfejsu) || [];
      odczyt.typ = opisOdczytu?.uczestnicy ? "uczestnicy" : "nierozpoznany";
      const wiersze = [...tabela.rows].filter(wiersz => wiersz.closest("table") === tabela);
      const naglowki = wiersze.filter(wiersz => wiersz.closest("thead") || [...wiersz.cells].some(komorka => komorka.tagName === "TH"));
      const kolumny = naglowki.map(wiersz => [...wiersz.cells].map((komorka, kolumna) => ({ kolumna: kolumna + 1, tekst: tekstInterfejsu(komorka.textContent), colSpan: komorka.colSpan, rowSpan: komorka.rowSpan })));
      const nazwy = kolumny.flat().map(opis => normalizuj(opis.tekst));
      const rola = nazwy.includes("imię i nazwisko") || (nazwy.includes("imię") && nazwy.includes("nazwisko")) ? "lista uczestników" : nazwy.includes("nip") && nazwy.includes("firma") ? "lista klientów" : nazwy.includes("tytuł szkolenia") && nazwy.includes("termin od") ? "lista szkoleń" : "nierozpoznana";
      const przyklad = wiersze.find(wiersz => !naglowki.includes(wiersz));
      return { indeks, ...atrybuty(tabela), odczyt, rola, podstawaRoli: "Wyłącznie nagłówki; hipoteza do potwierdzenia", liczbaWierszy: wiersze.length,
        liczbaKolumn: Math.max(0, ...wiersze.map(wiersz => [...wiersz.cells].reduce((suma, komorka) => suma + komorka.colSpan, 0))),
        naglowki: kolumny, przykladowyWiersz: przyklad ? { liczbaKomorek: przyklad.cells.length, komorki: [...przyklad.cells].map((komorka, kolumna) => ({ kolumna: kolumna + 1, colSpan: komorka.colSpan, rowSpan: komorka.rowSpan, ...struktura(komorka) })) } : null,
        kontrolki: kontrolki(tabela) };
    });
    const formularze = [...dokument.querySelectorAll("form")].map((formularz, indeks) => ({ indeks, ...atrybuty(formularz), pola: kontrolki(formularz) }));
    const paskiPodTabelami = [...dokument.querySelectorAll("table")].map((tabela, indeksTabeli) => {
      const kontener = tabela.nextElementSibling;
      if (!kontener) return null;
      return { indeksTabeli, relacja: "nextElementSibling", kontener: atrybuty(kontener),
        kontrolki: [...kontener.querySelectorAll('button,a[href],input[type="button"],input[type="submit"]')].filter(asystent.widoczny).map(kontrolka => {
          const href = kontrolka.getAttribute("href");
          let adresAkcji = "";
          try { if (href) { const cel = new URL(href, adres); adresAkcji = maskujSciezke(cel.pathname) + (cel.search ? "?<PARAMETRY_ZREDAGOWANE>" : ""); } } catch { /* Surowe akcje można sprawdzić lokalnie w przypisaniu. */ }
          return { ...atrybuty(kontrolka), tekst: tekstInterfejsu(kontrolka.textContent || kontrolka.value), href: adresAkcji,
            onclick: kontrolka.hasAttribute("onclick") ? "<HANDLER_DO_ODCZYTU_LOKALNIE>" : "", formularz: kontrolka.closest("form") ? atrybuty(kontrolka.closest("form")) : null };
        }) };
    }).filter(opis => opis?.kontrolki.length);
    const nawigacja = [...dokument.querySelectorAll("a[href], nav button, [role=navigation] button")].filter(asystent.widoczny).slice(0, 300).map(element => {
      let href = "";
      try { const cel = new URL(element.getAttribute("href"), adres); if (["https:", "http:"].includes(cel.protocol) && cel.origin === new URL(adres).origin) href = maskujSciezke(cel.pathname); } catch { /* Nie raportujemy niepoprawnych adresów. */ }
      return { ...atrybuty(element), tekst: tekstInterfejsu(element.textContent), href };
    });
    const naglowki = [...dokument.querySelectorAll("h1, h2")].filter(asystent.widoczny).map(element => tekstInterfejsu(element.textContent));
    const celeNawigacji = ["Strona główna", "Dodaj nowego klienta", "Zweryfikuj NIP odbiorcy", "Dodaj szkolenie – Z", "Dodaj nowe szkolenie"].map(tekst => ({
      tekst, kandydaci: nawigacja.filter(opis => opis.tekst === tekst), kryterium: "Dokładny tekst interfejsu; wymaga potwierdzenia na CRM"
    }));
    return { wersja: 1, stanOperacyjny: asystent.generujRaportSerwisowy(stanOperacyjny, stanOperacyjny.zdarzenia || []), pathname: maskujSciezke(new URL(adres).pathname), widok: naglowki.filter(tekst => tekst !== "<REDACTED>").join(" / ") || "nierozpoznany",
      obserwator: { aktywny: obserwator.aktywny === true, liczbaPartii: Number(obserwator.liczbaPartii) || 0, opoznienieMs: 300 },
      liczbaTabel: tabele.length, tabele, paskiPodTabelami, formularze, kontrolki: kontrolki(dokument), nawigacja, celeNawigacji,
      ograniczenia: "Nieznane teksty i id/class/name spoza słownika technicznego są redagowane. Oznaczenia atrybutów są spójne tylko wewnątrz raportu. Bez query, hash, wartości pól i wartości opcji select oraz HTML. Struktura: 3 poziomy, 20 dzieci; kontrolki: 300, opcje: 100. Tylko bieżący dokument, bez iframe i Shadow DOM CRM." };
  }
  Object.assign(asystent, { generujRaport });
})();
