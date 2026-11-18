(() => {
  "use strict";
  if (typeof module !== "undefined" && !globalThis.AsystentCRM?.dopasowaniaSzkolen) require("./szkolenia-dopasowania.js");
  const { normalizujWartosc, dopasowaniaSzkolen: dopasowania } = globalThis.AsystentCRM;
  const domyslnyTypSzkolenia = "Zamknięte";
  const kolumny = [
    ["termin", "Termin szkolenia"], ["emailAgaty", "email AGATA"], ["wybor", "Kiedy nas wybrali?"],
    ["grupa", "Grupa"], ["klient", "Dla kogo?"], ["miasto", "Miasto"], ["miejsce", "Gdzie?"],
    ["trener", "Trener"], ["tytul", "Tytuł"], ["materialy", "Materiały online czy druk"],
    ["liczba", "Ilość osób"], ["wysylka", "Data wysyłki paczki / online w CRM"], ["wysyla", "Wysyła"],
    ["kontakt", "Kontakt"], ["cena", "Cena netto"]
  ];
  const adnotacja = "!! UWAGA !! - dodane z tabelki\nUpewnij się czy dane są aktualne!";

  function odczytajTsv(tekst) {
    const wiersze = [];
    const komorkaTsv = /(?:"((?:[^"]|"")*)"(?=\t|\n|$)|([^\t\n]*))([\t\n]|$)/y;
    let poczatek = 0, pozycja = 0, numer = 1, komorki = [], blad = false;
    while (pozycja <= tekst.length) {
      komorkaTsv.lastIndex = pozycja;
      const [dopasowanie, cytowana, zwykla, separator] = komorkaTsv.exec(tekst);
      pozycja += dopasowanie.length;
      blad ||= zwykla?.startsWith('"') === true;
      komorki.push(cytowana === undefined ? zwykla : cytowana.replace(/""/g, '"'));
      if (separator === "\t") continue;
      const wejscie = tekst.slice(poczatek, separator ? pozycja - 1 : pozycja);
      wiersze.push({ numer, wejscie, komorki, blad });
      if (!separator) break;
      numer += wejscie.split("\n").length;
      poczatek = pozycja;
      komorki = [];
      blad = false;
    }
    return wiersze;
  }

  function odczytajMarkdown(tekst) {
    return tekst.split("\n").map((wejscie, indeks) => {
      const komorki = wejscie.trim().split(/(?<!\\)\|/);
      if (komorki[0] === "" && komorki.length > 1) komorki.shift();
      if (komorki.at(-1) === "" && komorki.length > 1) komorki.pop();
      return { numer: indeks + 1, wejscie, komorki };
    });
  }

  function odczytajTabeleSzkolen(zrodlo) {
    const tekst = zrodlo.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
    const pierwszy = tekst.split("\n").find(wiersz => wiersz.trim()) || "";
    const markdown = !pierwszy.includes("\t") && !pierwszy.startsWith('"') && pierwszy.includes("|");
    const wiersze = (markdown ? odczytajMarkdown(tekst) : odczytajTsv(tekst)).filter(wiersz => /\S|\t/.test(wiersz.wejscie));
    const oczekiwane = kolumny.map(([, etykieta]) => etykieta.toLowerCase());
    const odczytajKomorki = komorki => komorki.map(wartosc => (markdown
      ? wartosc.replace(/\\\|/g, "|").replace(/\*\*(.+?)\*\*|__(.+?)__/g, (_, gwiazdki, podkreslenia) => gwiazdki ?? podkreslenia)
      : wartosc).trim());
    const naglowki = odczytajKomorki(wiersze[0]?.komorki ?? []).map(wartosc => wartosc.toLowerCase().replace(/\s+/g, " "));
    const wyrownanie = markdown && wiersze[1]?.komorki.every(wartosc => /^\s*:?-{3,}:?\s*$/.test(wartosc));
    const zNaglowkiem = wyrownanie || naglowki[0] === oczekiwane[0] || naglowki.filter(wartosc => oczekiwane.includes(wartosc)).length >= 3;
    const kolejnosc = zNaglowkiem ? oczekiwane.map(etykieta => naglowki.indexOf(etykieta)) : oczekiwane.map((_, indeks) => indeks);
    if (zNaglowkiem && (wiersze[0].blad || naglowki.length !== kolumny.length || kolejnosc.includes(-1)
        || (wyrownanie && wiersze[1].komorki.length !== kolumny.length))) {
      return { rekordy: [], bledy: ["Nagłówki muszą jednoznacznie odpowiadać wszystkim 15 kolumnom. Sprawdź również separator Markdown."] };
    }
    const rekordy = [], bledy = [];
    for (const wiersz of wiersze.slice(zNaglowkiem ? (wyrownanie ? 2 : 1) : 0)) {
      if (wiersz.blad || wiersz.komorki.length !== kolumny.length) {
        bledy.push(`Wiersz ${wiersz.numer}: ${wiersz.blad ? "nieprawidłowe cytowanie TSV" : `oczekiwano 15 kolumn, odczytano ${wiersz.komorki.length}`}.`);
        continue;
      }
      const wartosci = odczytajKomorki(wiersz.komorki);
      const pola = Object.fromEntries(kolumny.map(([klucz], indeks) => {
        const wartosc = wartosci[kolejnosc[indeks]];
        return [klucz, markdown || klucz === "kontakt" ? wartosc.replace(/<br\s*\/?>/gi, "\n") : wartosc];
      }));
      rekordy.push({ oryginal: wiersz, pola });
    }
    return { rekordy, bledy };
  }

  function ocenSzkolenie(pola, potwierdzonyTrener = false) {
    const bledy = {};
    let termin, grupa, liczba;
    try { termin = normalizujWartosc(pola.termin, "data"); }
    catch (blad) { bledy.termin = blad.message; }
    if (pola.grupa.trim()) {
      const czesci = pola.grupa.trim().match(/^(\d+)\s*\/\s*(\d+)$/)?.slice(1).map(Number);
      if (czesci?.every(wartosc => Number.isSafeInteger(wartosc) && wartosc > 0) && czesci[0] <= czesci[1]) {
        grupa = `Grupa ${czesci[0]} z ${czesci[1]}`;
      } else bledy.grupa = "Wpisz numer i liczbę grup, np. 1/2.";
    }
    if (pola.liczba.trim()) {
      liczba = Number(pola.liczba);
      if (!/^\d+$/.test(pola.liczba.trim()) || !Number.isSafeInteger(liczba) || liczba <= 0) {
        bledy.liczba = "Wpisz dodatnią liczbę całkowitą.";
        liczba = undefined;
      }
    }
    const rozpoznaneMiasto = dopasowania.rozpoznajMiasto(pola.miasto);
    const miasto = rozpoznaneMiasto.wartosc;
    if (rozpoznaneMiasto.status === "niejednoznaczne") bledy.miasto = `Niejednoznaczna miejscowość. Wpisz pełną nazwę: ${rozpoznaneMiasto.opcje.join(" lub ")}.`;
    const trener = dopasowania.wyodrebnijNazwisko(pola.trener);
    const poprawneNazwisko = /^[\p{L}\p{M}]+(?:[-'’ ][\p{L}\p{M}]+)*$/u.test(trener);
    if (!poprawneNazwisko || (trener.includes(" ") && !potwierdzonyTrener)) {
      bledy.trener = "Wpisz samo nazwisko lub potwierdź odczytane nazwisko wieloczłonowe.";
    }
    for (const klucz of ["klient", "tytul", "typ"]) {
      if (!pola[klucz]?.trim()) bledy[klucz] = "Uzupełnij pole.";
    }
    return { bledy, termin, miasto, trener, grupa, liczba };
  }

  function przygotujUwagi(ocena, uwagi = "") {
    const dodatki = [ocena.grupa, ocena.liczba && `Planowana liczba uczestników: ${ocena.liczba}`].filter(Boolean);
    const wygenerowane = dodatki.length ? `${adnotacja}\n\n${dodatki.join("\n")}` : adnotacja;
    if (uwagi === wygenerowane || uwagi.startsWith(wygenerowane + "\n\n")) return uwagi;
    return uwagi ? `${wygenerowane}\n\n${uwagi}` : wygenerowane;
  }

  function uruchomImportSzkolen(element, zapisz) {
    const sekcja = element("szkolenia-z-tabelki");
    const zrodlo = element("szkolenia-zrodlo");
    const typ = element("szkolenia-domyslny-typ");
    const status = element("szkolenia-status");
    const wynik = element("szkolenia-wynik");
    const kluczTypu = "asystentDomyslnyTypSzkolenia";
    const polaGlowne = new Set(["termin", "grupa", "klient", "miasto", "trener", "tytul", "liczba"]);
    let rekordy = [], bledy = [], przeanalizowane = "", zegar;

    function dodaj(rodzic, znacznik, tekst = "") {
      const wezel = document.createElement(znacznik);
      wezel.textContent = tekst;
      rodzic.append(wezel);
      return wezel;
    }

    function wyczysc(komunikat) {
      clearTimeout(zegar);
      zrodlo.value = przeanalizowane = "";
      rekordy = [];
      bledy = [];
      wynik.replaceChildren();
      wynik.hidden = false;
      status.textContent = komunikat;
    }

    function odnawiajWaznosc() {
      clearTimeout(zegar);
      zegar = setTimeout(() => wyczysc("Dane robocze wygasły."), 2 * 60 * 60 * 1000);
    }

    function podsumuj() {
      wynik.hidden = zrodlo.value !== przeanalizowane;
      const gotowe = rekordy.filter(rekord => !Object.keys(rekord.ocena.bledy).length).length;
      if (wynik.hidden) status.textContent = "Treść zmieniona. Kliknij Analizuj, aby odświeżyć podgląd.";
      else if (!rekordy.length && !bledy.length) status.textContent = "Brak wierszy danych.";
      else status.textContent = `Gotowe w podglądzie: ${gotowe} z ${rekordy.length + bledy.length}. ${bledy.length ? "Popraw strukturę we wklejonej tabeli." : ""}`.trim();
    }

    function pokazRekord(rekord) {
      const karta = dodaj(wynik, "details");
      const naglowek = dodaj(karta, "summary");
      const dodatkowe = document.createElement("details");
      dodaj(dodatkowe, "summary", "Pozostałe dane z tabelki");
      const bledyPol = new Map();
      function dodajPole(rodzic, klucz, etykieta, wartosc, wielowierszowe, zmien) {
        const identyfikator = `szkolenie-${rekord.oryginal.numer}-${klucz}`;
        dodaj(rodzic, "label", etykieta).htmlFor = identyfikator;
        const pole = dodaj(rodzic, wielowierszowe ? "textarea" : "input");
        pole.id = identyfikator;
        pole.spellcheck = false;
        pole.value = wartosc;
        if (zmien) {
          const blad = dodaj(rodzic, "p");
          blad.id = identyfikator + "-blad";
          blad.className = "pomoc";
          pole.setAttribute("aria-describedby", blad.id);
          bledyPol.set(klucz, { pole, blad });
          pole.addEventListener("input", () => { zmien(pole.value); odswiezPoEdycji(); });
        } else pole.readOnly = true;
        return pole;
      }

      for (const [klucz, etykieta] of kolumny) {
        dodajPole(polaGlowne.has(klucz) ? karta : dodatkowe, klucz, etykieta, rekord.pola[klucz],
          klucz === "kontakt" || rekord.pola[klucz].includes("\n"), wartosc => {
            rekord.pola[klucz] = wartosc;
            if (klucz === "trener") { rekord.potwierdzonyTrener = false; potwierdzenie.checked = false; }
          });
      }
      const etykietaPotwierdzenia = dodaj(karta, "label");
      const potwierdzenie = dodaj(etykietaPotwierdzenia, "input");
      potwierdzenie.type = "checkbox";
      potwierdzenie.checked = rekord.potwierdzonyTrener;
      etykietaPotwierdzenia.append(" Potwierdzam, że fraza trenera zawiera wyłącznie nazwisko.");
      potwierdzenie.addEventListener("change", () => { rekord.potwierdzonyTrener = potwierdzenie.checked; odswiezPoEdycji(); });
      dodajPole(karta, "typ", "Typ szkolenia", rekord.pola.typ, false, wartosc => { rekord.pola.typ = wartosc; });
      const odczyt = dodaj(karta, "p");
      odczyt.className = "pomoc";
      karta.append(dodatkowe);
      dodajPole(karta, "uwagi", "Własne uwagi", rekord.uwagi, true, wartosc => { rekord.uwagi = wartosc; });
      const podglad = dodajPole(karta, "podglad", "Podgląd Uwag", "", true);
      const wyszukiwanie = dodaj(karta, "details");
      dodaj(wyszukiwanie, "summary", "Dopasowania w CRM (tytuł, klient, trener)");
      const stanWyszukiwania = dodaj(wyszukiwanie, "p");
      stanWyszukiwania.setAttribute("role", "status");
      const szukaj = dodaj(wyszukiwanie, "button", "Szukaj w CRM");
      szukaj.type = "button";
      const listy = dodaj(wyszukiwanie, "div");
      const komunikatyStatusu = {
        jedno: "Jedno jednoznaczne dopasowanie — potwierdź je.",
        wiele: "Kilka dopasowań — wybierz właściwe z listy.",
        podobne: "Tylko podobne pozycje — wymagany wybór.",
        brak: "Nie znaleziono.",
        "bez-zrodla": "Wyszukiwanie w CRM nie jest jeszcze podłączone — wybierz ręcznie w formularzu CRM."
      };
      szukaj.addEventListener("click", async () => {
        listy.replaceChildren();
        const zrodlo = globalThis.AsystentCRM.zrodloDopasowan;
        const ocena = rekord.ocena;
        const zadania = [
          ["tytuly", "Tytuł szkolenia", rekord.pola.tytul, dopasowania.dopasujTytul, false],
          ["klienci", "Klient", rekord.pola.klient, dopasowania.dopasujKlienta, true],
          ["trenerzy", "Trener", ocena.bledy.trener ? "" : ocena.trener, dopasowania.dopasujTrenera, false]
        ];
        stanWyszukiwania.textContent = "";
        for (const [nazwaZrodla, etykieta, fraza, dopasuj, zNip] of zadania) {
          let kandydaci;
          try { kandydaci = fraza && typeof zrodlo?.[nazwaZrodla] === "function" ? await zrodlo[nazwaZrodla](fraza) : undefined; }
          catch { kandydaci = undefined; }
          const dopasowanie = dopasuj(fraza, kandydaci);
          const wiersz = dodaj(listy, "p");
          wiersz.textContent = `${etykieta}: ${fraza ? komunikatyStatusu[dopasowanie.status] : "uzupełnij frazę wyszukiwania."}`;
          if (!dopasowanie.kandydaci.length) continue;
          // Zawsze jawny wybór — także dla klientów o tej samej nazwie i różnych NIP.
          const lista = dodaj(listy, "select");
          lista.id = `szkolenie-${rekord.oryginal.numer}-dopasowanie-${nazwaZrodla}`;
          dodaj(lista, "option", "— wybierz —").value = "";
          dopasowanie.kandydaci.forEach((kandydat, indeks) => {
            const opis = dopasowania.opisKlienta(kandydat);
            const tekst = zNip ? [opis.nazwa, opis.dodatkowe, opis.nip && `NIP ${opis.nip}`].filter(Boolean).join(" — ") : opis.nazwa;
            const opcja = dodaj(lista, "option", tekst);
            opcja.value = String(indeks);
            if (zNip) opcja.style.cssText = "text-align:right";
          });
          lista.addEventListener("change", () => {
            rekord.dopasowania = { ...rekord.dopasowania, [nazwaZrodla]: dopasowania.wybierz(dopasowanie, lista.value === "" ? NaN : Number(lista.value)).wybor };
          });
        }
        stanWyszukiwania.textContent = "Wybór służy wyłącznie do kontroli; nic nie jest zapisywane w CRM.";
      });
      const formularzTerminu = globalThis.AsystentFormularzTerminu;
      let plan;
      let wskazowka, przygotuj, zastosuj, stanFormularza, zmiany;
      if (formularzTerminu) {
        const sekcjaCrm = dodaj(karta, "details");
        dodaj(sekcjaCrm, "summary", "Uzupełnij nowy termin w CRM");
        wskazowka = dodaj(sekcjaCrm, "p");
        const etykietaZastapienia = dodaj(sekcjaCrm, "label");
        const zastap = dodaj(etykietaZastapienia, "input");
        zastap.type = "checkbox";
        etykietaZastapienia.append(" Pokaż także propozycje zastąpienia wpisanej miejscowości lub wybranego typu.");
        zastap.addEventListener("change", uniewaznijPlan);
        przygotuj = dodaj(sekcjaCrm, "button", "Potwierdzam szkolenie — sprawdź formularz");
        przygotuj.type = "button";
        stanFormularza = dodaj(sekcjaCrm, "p");
        stanFormularza.setAttribute("role", "status");
        zmiany = dodaj(sekcjaCrm, "ul");
        zastosuj = dodaj(sekcjaCrm, "button", "Uzupełnij wskazane pola");
        zastosuj.type = "button";
        zastosuj.hidden = true;
        przygotuj.addEventListener("click", () => {
          uniewaznijPlan();
          if (zrodlo.value !== przeanalizowane || Object.keys(rekord.ocena.bledy).length) return;
          odnawiajWaznosc();
          try {
            plan = formularzTerminu.przygotujUzupelnienieTerminu({
              data: rekord.ocena.termin, miasto: rekord.ocena.miasto, typ: rekord.pola.typ,
              uwagi: przygotujUwagi(rekord.ocena, rekord.uwagi), zastap: zastap.checked
            });
            for (const { etykieta, opisPrzed, po } of plan.operacje) {
              const przed = opisPrzed && etykieta !== "Uwagi" ? `${opisPrzed} → ` : "";
              dodaj(zmiany, "li", `${etykieta}: ${przed}${etykieta === "Typ szkolenia" ? rekord.pola.typ : po}`);
            }
            for (const tekst of plan.komunikaty) dodaj(zmiany, "li", tekst);
            stanFormularza.textContent = plan.operacje.length ? "Sprawdź proponowane wartości." : "Brak zmian do zastosowania.";
            zastosuj.hidden = !plan.operacje.length;
          } catch (blad) { stanFormularza.textContent = blad.message; }
        });
        zastosuj.addEventListener("click", () => {
          if (!plan || zrodlo.value !== przeanalizowane) return;
          const zatwierdzony = plan;
          uniewaznijPlan();
          odnawiajWaznosc();
          try {
            const liczba = formularzTerminu.uzupelnijTermin(zatwierdzony);
            stanFormularza.textContent = `Uzupełniono pól: ${liczba}. Sprawdź formularz i zapisz ręcznie w CRM.`;
          } catch (blad) { stanFormularza.textContent = blad.message; }
        });
      }

      function uniewaznijPlan() {
        plan = undefined;
        if (!zastosuj) return;
        zastosuj.hidden = true;
        zmiany.replaceChildren();
        stanFormularza.textContent = "";
      }

      function odswiez() {
        const ocena = rekord.ocena = ocenSzkolenie(rekord.pola, rekord.potwierdzonyTrener);
        const gotowy = !Object.keys(ocena.bledy).length;
        naglowek.textContent = `Wiersz ${rekord.oryginal.numer} · ${gotowy ? "Gotowy" : "Do poprawy"} · ${rekord.pola.tytul || "Bez tytułu"}`;
        odczyt.textContent = [
          ocena.termin && `Termin: ${ocena.termin}`, ocena.miasto && `Miasto: ${ocena.miasto}`,
          ocena.trener && `Fraza trenera: ${ocena.trener}`
        ].filter(Boolean).join(" · ");
        for (const [klucz, { pole, blad }] of bledyPol) {
          blad.textContent = ocena.bledy[klucz] || "";
          blad.hidden = !ocena.bledy[klucz];
          pole.setAttribute("aria-invalid", String(!blad.hidden));
        }
        podglad.value = przygotujUwagi(ocena, rekord.uwagi);
        if (wskazowka) {
          wskazowka.textContent = `Wyszukaj ręcznie w CRM szkolenie „${rekord.pola.tytul}”, klienta „${rekord.pola.klient}” i trenera według nazwiska „${ocena.bledy.trener ? "do poprawy" : ocena.trener}”. Jeśli tytułu brakuje, utwórz szkolenie ręcznie. Przy powtarzających się nazwach wybierz właściwy rekord w CRM, korzystając z NIP lub innych identyfikatorów, jeśli są widoczne.`;
          if (!formularzTerminu.rozpoznajNowyTermin()) {
            wskazowka.textContent += " Jeśli przejście do nowego terminu przeładuje stronę, wklej tabelkę ponownie w formularzu.";
          }
          przygotuj.disabled = !gotowy;
        }
      }
      function odswiezPoEdycji() {
        uniewaznijPlan();
        odswiez();
        podsumuj();
        odnawiajWaznosc();
      }
      odswiez();
    }

    zrodlo.addEventListener("input", () => { podsumuj(); odnawiajWaznosc(); });
    element("szkolenia-analizuj").addEventListener("click", () => {
      if (zrodlo.value === przeanalizowane) {
        podsumuj();
        odnawiajWaznosc();
        return;
      }
      const poprzednie = new Map(rekordy.map(rekord => [rekord.oryginal.numer, rekord]));
      const tabela = odczytajTabeleSzkolen(zrodlo.value);
      przeanalizowane = zrodlo.value;
      bledy = tabela.bledy;
      rekordy = tabela.rekordy.map(rekord => {
        const poprzedni = poprzednie.get(rekord.oryginal.numer);
        if (poprzedni?.oryginal.wejscie === rekord.oryginal.wejscie && kolumny.every(([klucz]) => poprzedni.wejscie[klucz] === rekord.pola[klucz])) return poprzedni;
        return { ...rekord, wejscie: rekord.pola, pola: { ...rekord.pola, typ: typ.value || domyslnyTypSzkolenia }, uwagi: "", potwierdzonyTrener: false, dopasowania: {} };
      });
      wynik.replaceChildren();
      if (bledy.length) {
        const lista = dodaj(wynik, "ul");
        for (const blad of bledy) dodaj(lista, "li", blad);
      }
      for (const rekord of rekordy) pokazRekord(rekord);
      podsumuj();
      odnawiajWaznosc();
    });
    element("szkolenia-wyczysc").addEventListener("click", () => wyczysc("Dane robocze usunięte."));

    function ustawTyp(wartosc) {
      typ.value = typeof wartosc === "string" && wartosc.trim() ? wartosc.trim() : domyslnyTypSzkolenia;
    }
    typ.addEventListener("change", () => {
      ustawTyp(typ.value);
      void zapisz(kluczTypu, typ.value);
    });
    chrome.storage.onChanged.addListener((zmiany, obszar) => {
      if (obszar === "local" && zmiany[kluczTypu]) ustawTyp(zmiany[kluczTypu].newValue);
    });
    void (async () => {
      try { ustawTyp((await chrome.storage.local.get(kluczTypu))[kluczTypu]); }
      catch { ustawTyp(domyslnyTypSzkolenia); }
      typ.disabled = false;
      sekcja.hidden = false;
    })();
  }

  const funkcje = { domyslnyTypSzkolenia, odczytajTabeleSzkolen, ocenSzkolenie, przygotujUwagi, uruchomImportSzkolen };
  Object.assign(globalThis.AsystentCRM, funkcje);
  if (typeof module !== "undefined") module.exports = funkcje;
})();
