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
    let termin, koniec, grupa, liczba;
    try {
      const tekst = pola.termin.trim();
      const pelneDaty = tekst.split(/\s+[-–—]\s+|\s*[–—]\s*/);
      const skroconyZakres = /^(\d{1,2})(?:[./](\d{1,2}))?\s*[-–—]\s*(\d{1,2})[./](\d{1,2})[./](\d{4})$/.exec(tekst);
      if (skroconyZakres) {
        const [, dzienOd, miesiacOd, dzienDo, miesiacDo, rok] = skroconyZakres;
        const zloz = (dzien, miesiac) => `${rok}-${miesiac.padStart(2, "0")}-${dzien.padStart(2, "0")}`;
        termin = normalizujWartosc(zloz(dzienOd, miesiacOd ?? miesiacDo), "data");
        koniec = normalizujWartosc(zloz(dzienDo, miesiacDo), "data");
      } else {
        termin = normalizujWartosc(pelneDaty[0], "data");
        if (pelneDaty.length > 2) throw new Error("Wskaż jeden zakres dat szkolenia.");
        if (pelneDaty.length === 2) koniec = normalizujWartosc(pelneDaty[1], "data");
      }
      if (koniec && koniec < termin) throw new Error("Koniec terminu jest przed jego początkiem.");
    }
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
    return { bledy, termin, miasto, trener, grupa, liczba, ...(koniec ? { koniec } : {}) };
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
    const sekcjeRekordow = new WeakMap();
    let numerSekcji = 0;
    const importTerminu = globalThis.AsystentCRM.importTerminu;
    const pamiec = importTerminu?.polacz();
    let rekordAktywny, zajety = false, uzbrojony, zapisTrwa = false;
    let zegarOperacji;
    const nazwyWynikow = {
      zapisano: "Zapisano i potwierdzono", odrzucono: "CRM odrzucił zapis",
      niepotwierdzony: "Wynik zapisu niepotwierdzony", interwencja: "Wymagana ręczna interwencja"
    };

    const operacja = () => pamiec?.operacja?.dane;
    const oczekujeNaWynik = () => ["zapis-trwa", "wynik"].includes(operacja()?.etap);
    const stanOperacji = pamiec && dodaj(sekcja, "div");
    const komunikatOperacji = pamiec && dodaj(stanOperacji, "p");
    komunikatOperacji?.setAttribute("role", "status");
    const wznow = pamiec && przycisk(stanOperacji, "Wznów import");
    const anuluj = pamiec && przycisk(stanOperacji, "Anuluj i usuń dane importu");
    const sprawdzWynik = pamiec && przycisk(stanOperacji, "Sprawdź wynik zapisu");

    function przycisk(rodzic, tekst) {
      const element = dodaj(rodzic, "button", tekst);
      element.type = "button";
      return element;
    }

    function pokazOperacje() {
      if (!pamiec) return;
      const dane = operacja();
      clearTimeout(zegarOperacji);
      wznow.hidden = !dane || !!rekordAktywny || oczekujeNaWynik();
      anuluj.hidden = !dane;
      sprawdzWynik.hidden = !oczekujeNaWynik() || ["zapisano", "odrzucono"].includes(dane.wynik?.status);
      komunikatOperacji.textContent = dane?.wynik ? `${nazwyWynikow[dane.wynik.status]}${dane.wynik.identyfikator ? " · ID " + dane.wynik.identyfikator : ""}.` :
        dane?.etap === "zapis-trwa" ? "Oczekiwanie na potwierdzenie zapisu CRM." :
          dane ? `Rozpoczęty import · ${dane.rekord.pola.tytul}` : "";
      if (dane?.tworzenieTytulu && !dane.rekord.dopasowania.tytuly) komunikatOperacji.textContent += " Po pracy w formularzu wyszukaj tytuł ponownie.";
      if (dane?.blad) komunikatOperacji.textContent += " " + dane.blad;
      if (dane) zegarOperacji = setTimeout(() => {
        void zrob(async () => {
          if (await pamiec.odczytaj()) return;
          rekordAktywny = uzbrojony = undefined;
          wyczysc("Dane robocze importu wygasły.");
        });
      }, Math.max(0, pamiec.operacja.wygasa - Date.now()) + 50);
    }

    async function zrob(zadanie) {
      if (zajety) return;
      zajety = true;
      try { await zadanie(); }
      catch (blad) {
        if (rekordAktywny && !oczekujeNaWynik()) await pamiec.zapisz({ blad: blad.message }).catch(() => {});
        pokazOperacje();
        komunikatOperacji.textContent = blad.message;
      } finally { zajety = false; }
    }

    function migawka(rekord) {
      const { oryginal, pola, wejscie, uwagi, potwierdzonyTrener, dopasowania, dataDo } = rekord;
      return structuredClone({ oryginal, pola, wejscie, uwagi, potwierdzonyTrener, dopasowania, dataDo });
    }

    async function zapiszRekord(rekord, zmiany = {}) {
      if (rekord !== rekordAktywny || oczekujeNaWynik()) return;
      await pamiec.zapisz({ rekord: migawka(rekord), ...zmiany });
      pokazOperacje();
    }

    function odtworz() {
      if (!operacja() || oczekujeNaWynik()) return;
      rekordAktywny = structuredClone(operacja().rekord);
      zrodlo.value = przeanalizowane = rekordAktywny.oryginal.wejscie;
      rekordy = [rekordAktywny];
      bledy = [];
      wynik.replaceChildren();
      pokazRekord(rekordAktywny).open = true;
      sekcja.open = true;
      podsumuj();
      pokazOperacje();
    }

    async function odczytajWynik() {
      const zapis = operacja()?.zapis;
      if (!zapis || !oczekujeNaWynik()) return;
      let wynikZapisu;
      try {
        wynikZapisu = await importTerminu.sprawdzWynik(zapis);
      } catch {
        wynikZapisu = { status: "interwencja" };
      }
      await pamiec.zapisz({ etap: "wynik", wynik: wynikZapisu });
      pokazOperacje();
    }

    if (pamiec) {
      pokazOperacje();
      wznow.addEventListener("click", odtworz);
      anuluj.addEventListener("click", () => void zrob(async () => {
        await pamiec.anuluj();
        rekordAktywny = uzbrojony = undefined;
        zapisTrwa = false;
        wyczysc("Anulowano import i usunięto dane robocze.");
        pokazOperacje();
      }));
      sprawdzWynik.addEventListener("click", () => void zrob(odczytajWynik));
      void zrob(async () => {
        await pamiec.odczytaj();
        pokazOperacje();
        if (operacja()?.etap === "zapis-trwa" && operacja()?.zapis.dokument !== importTerminu.dokument) await odczytajWynik();
        odtworz();
      });
      nasluchujZapisu();
      window.addEventListener("pageshow", zdarzenie => {
        if (!zdarzenie.persisted || !sekcja.isConnected) return;
        rekordAktywny = uzbrojony = undefined;
        zapisTrwa = false;
        nasluchujZapisu();
        void zrob(async () => {
          if (!(await pamiec.odczytaj())) wyczysc("Dane robocze nie są już dostępne.");
          pokazOperacje();
          odtworz();
        });
      });
    }

    function nasluchujZapisu() {
      const dokumentPanelu = new AbortController();
      window.addEventListener("pagehide", () => dokumentPanelu.abort(), { once: true });
      function obsluz(zdarzenie) {
        if (uzbrojony?.ponawiany) return;
        if (!sekcja.isConnected) { dokumentPanelu.abort(); return; }
        const klikniecie = zdarzenie.type === "click";
        const link = klikniecie ? zdarzenie.target.closest?.("a#todo_del") : null;
        if (klikniecie && !link) return;
        const termin = uzbrojony?.termin ?? globalThis.AsystentFormularzTerminu?.rozpoznajNowyTermin();
        if (!termin || (klikniecie ? document.querySelectorAll("a#todo_del").length !== 1 :
            zdarzenie.target !== termin.formularz)) return;
        const przypisanie = rekordAktywny?.dopasowania.tytuly;
        if (!uzbrojony && przypisanie?.identyfikator !== termin.identyfikator) return;
        zdarzenie.preventDefault();
        zdarzenie.stopImmediatePropagation();
        if (zapisTrwa || !zdarzenie.isTrusted) return;
        const przyciskZapisu = uzbrojony?.przyciskZapisu;
        if (!uzbrojony || (klikniecie && link !== przyciskZapisu)) {
          komunikatOperacji.textContent = "Przed zapisem sprawdź pola i zweryfikuj ten formularz w Asystencie.";
          return;
        }
        zapisTrwa = true;
        const gotowy = uzbrojony;
        void (async () => {
          let oznaczonoProbe = false;
          try {
            gotowy.sprawdz();
            await zapiszRekord(rekordAktywny, { etap: "zapis-trwa", zapis: gotowy.zapis, blad: "" });
            oznaczonoProbe = true;
            gotowy.sprawdz();
            gotowy.ponawiany = true;
            try {
              if (klikniecie) przyciskZapisu.click();
              else termin.formularz.requestSubmit(zdarzenie.submitter || undefined);
            } finally { gotowy.ponawiany = false; }
          } catch (blad) {
            zapisTrwa = oznaczonoProbe;
            if (oznaczonoProbe) await pamiec.zapisz({ etap: "wynik", wynik: { status: "interwencja" }, blad: blad.message });
            pokazOperacje();
            komunikatOperacji.textContent = blad.message;
          }
        })().catch(() => { komunikatOperacji.textContent = "Przerwano zapis. Sprawdź stan bezpośrednio w CRM."; });
      }
      for (const typ of ["click", "submit"]) document.addEventListener(typ, obsluz, { capture: true, signal: dokumentPanelu.signal });
    }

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
      const poprzednieSekcje = sekcjeRekordow.get(rekord);
      const kluczSekcji = poprzednieSekcje?.kluczSekcji ?? ++numerSekcji;
      const sekcje = { kluczSekcji };
      sekcjeRekordow.set(rekord, sekcje);
      function dodajSekcje(nazwa, rodzic) {
        const sekcja = document.createElement("details");
        sekcja.dataset.asystentSekcja = "szkolenie-" + kluczSekcji + "-" + nazwa;
        sekcja.open = poprzednieSekcje?.[nazwa]?.open ?? false;
        rodzic?.append(sekcja);
        sekcje[nazwa] = sekcja;
        return sekcja;
      }
      const karta = dodajSekcje("podglad", wynik);
      const naglowek = dodaj(karta, "summary");
      let rozpocznij;
      if (pamiec) {
        rozpocznij = przycisk(karta, "Rozpocznij dodawanie terminu");
        rozpocznij.hidden = rekord === rekordAktywny;
        rozpocznij.addEventListener("click", () => void zrob(async () => {
          if (zrodlo.value !== przeanalizowane || Object.keys(rekord.ocena.bledy).length) return;
          const formularz = globalThis.AsystentFormularzTerminu;
          await pamiec.rozpocznij({ rekord: migawka(rekord), etap: "dopasowania", blad: "" });
          rekordAktywny = rekord;
          rozpocznij.hidden = true;
          pokazOperacje();
          pokazPowiazania();
          odswiez();
          if (!formularz?.rozpoznajNowyTermin()) importTerminu.przejdzDoWyszukiwarki();
        }));
      }
      const dodatkowe = dodajSekcje("pozostale");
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
      if (pamiec) dodajPole(karta, "data-do", "Termin do (RRRR-MM-DD)", rekord.dataDo ?? ocenSzkolenie(rekord.pola, rekord.potwierdzonyTrener).koniec ?? "", false, wartosc => { rekord.dataDo = wartosc.trim(); });
      const odczyt = dodaj(karta, "p");
      odczyt.className = "pomoc";
      karta.append(dodatkowe);
      dodajPole(karta, "uwagi", "Własne uwagi", rekord.uwagi, true, wartosc => { rekord.uwagi = wartosc; });
      const podglad = dodajPole(karta, "podglad", "Podgląd Uwag", "", true);
      const wyszukiwanie = dodajSekcje("dopasowania", karta);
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
        "bez-zrodla": "Brak potwierdzonego źródła wyszukiwania w tym widoku CRM.",
        blad: "CRM nie udostępnił wyników wyszukiwania."
      };
      let generacjaWyszukiwania = 0;
      szukaj.addEventListener("click", async () => {
        if (szukaj.disabled || zrodlo.value !== przeanalizowane) return;
        const generacja = ++generacjaWyszukiwania;
        const adres = typeof location === "undefined" ? "" : location.href;
        const aktualne = () => generacja === generacjaWyszukiwania && karta.isConnected && !wynik.hidden && adres === location.href;
        szukaj.disabled = true;
        listy.replaceChildren();
        const adapter = globalThis.AsystentCRM.zrodloDopasowan;
        const ocena = rekord.ocena;
        const zadania = [
          ["tytuly", "Tytuł szkolenia", rekord.pola.tytul, dopasowania.dopasujTytul, false],
          ["klienci", "Klient", rekord.pola.klient, dopasowania.dopasujKlienta, true],
          ["trenerzy", "Trener", ocena.bledy.trener ? "" : ocena.trener, dopasowania.dopasujTrenera, false]
        ];
        stanWyszukiwania.textContent = "Szukam rekordów CRM…";
        const dopasowaniaZadan = await Promise.all(zadania.map(async ([nazwa, , fraza, dopasuj]) => {
          try {
            const kandydaci = !fraza ? undefined : importTerminu ? await importTerminu.szukaj(nazwa, fraza) : await adapter?.[nazwa]?.(fraza);
            return dopasuj(fraza, kandydaci);
          } catch (blad) { return { status: "blad", kandydaci: [], blad: blad.message }; }
        }));
        szukaj.disabled = false;
        if (!aktualne()) return;
        const bledyWyszukiwania = [];
        for (const [indeksZadania, [nazwaZrodla, etykieta, fraza, , zNip]] of zadania.entries()) {
          const dopasowanie = dopasowaniaZadan[indeksZadania];
          const wiersz = dodaj(listy, "p");
          const opisWyniku = zNip && dopasowanie.status === "brak" && dopasowanie.kandydaci.length ?
            "Brak zgodnej nazwy. Zweryfikuj rekordy zwrócone przez CRM." : komunikatyStatusu[dopasowanie.status];
          wiersz.textContent = `${etykieta}: ${fraza ? opisWyniku : "uzupełnij frazę wyszukiwania."}${dopasowanie.blad ? " " + dopasowanie.blad : ""}`;
          if (dopasowanie.blad) bledyWyszukiwania.push(`${etykieta}: ${dopasowanie.blad}`);
          if (nazwaZrodla === "tytuly" && dopasowanie.status === "brak" && importTerminu) {
            const utworz = przycisk(listy, "Otwórz formularz nowego szkolenia");
            utworz.addEventListener("click", () => void zrob(async () => {
              if (!aktualne() || rekord !== rekordAktywny || oczekujeNaWynik()) throw new Error("Rozpocznij import tego wiersza.");
              if (operacja()?.tworzenieTytulu) throw new Error("Sprawdź poprzednią próbę utworzenia szkolenia w CRM i ponownie wyszukaj tytuł.");
              const adresNowego = importTerminu.znajdzAdresNowegoTytulu();
              if (!adresNowego) throw new Error("Brak jednoznacznego odnośnika Dodaj nowe szkolenie w CRM.");
              const ponowne = dopasowania.dopasujTytul(fraza, await importTerminu.szukaj("tytuly", fraza));
              if (!aktualne() || ponowne.status !== "brak" || rekord.dopasowania.tytuly) {
                throw new Error("Ponownie wyszukaj tytuł. CRM wskazał zmianę wyników lub brak źródła.");
              }
              await zapiszRekord(rekord, { etap: "tworzenie-tytulu", tworzenieTytulu: true });
              if (aktualne()) location.assign(adresNowego);
            }));
          }
          if (!dopasowanie.kandydaci.length) continue;
          // Zawsze jawny wybór — także dla klientów o tej samej nazwie i różnych NIP.
          const lista = dodaj(listy, "select");
          lista.id = `szkolenie-${rekord.oryginal.numer}-dopasowanie-${nazwaZrodla}`;
          lista.setAttribute("aria-label", etykieta);
          dodaj(lista, "option", "— wybierz i potwierdź —").value = "";
          for (const kandydat of dopasowanie.kandydaci) {
            if (!kandydat.identyfikator) continue;
            const tekst = zNip ? globalThis.asystentWyborKlienta?.opiszDopasowanie(kandydat) : null;
            dodaj(lista, "option", tekst || `${kandydat.nazwa} — ID ${kandydat.identyfikator}`).value = String(kandydat.identyfikator);
          }
          lista.value = rekord.dopasowania[nazwaZrodla]?.identyfikator ?? "";
          lista.addEventListener("change", () => {
            if (!aktualne() || oczekujeNaWynik()) return;
            rekord.dopasowania = { ...rekord.dopasowania,
              [nazwaZrodla]: dopasowanie.kandydaci.find(kandydat => String(kandydat.identyfikator) === lista.value) ?? null };
            uniewaznijPlan();
            pokazPowiazania();
            if (rekord === rekordAktywny) void zapiszRekord(rekord, { etap: "dopasowania", blad: "" }).catch(blad => {
              komunikatOperacji.textContent = blad.message;
            });
          });
        }
        stanWyszukiwania.textContent = "Potwierdź właściwe rekordy. Przy identycznych nazwach klientów sprawdź NIP i miejscowość.";
        pokazPowiazania();
        if (rekord === rekordAktywny) void zapiszRekord(rekord, { blad: bledyWyszukiwania.join(" ") }).catch(blad => {
          komunikatOperacji.textContent = blad.message;
        });
      });
      const powiazania = pamiec && dodaj(wyszukiwanie, "p");
      const otworzTermin = pamiec && przycisk(wyszukiwanie, "Otwórz nowy termin wybranego szkolenia");
      otworzTermin?.addEventListener("click", () => void zrob(async () => {
        if (rekord !== rekordAktywny || oczekujeNaWynik() || zrodlo.value !== przeanalizowane) return;
        const tytul = rekord.dopasowania.tytuly;
        const adres = tytul && importTerminu.znajdzAdresTerminu(tytul);
        if (!adres) throw new Error("Brak potwierdzonego odnośnika do terminu. Otwórz wybrane szkolenie i formularz z menu CRM.");
        await zapiszRekord(rekord, { etap: "formularz" });
        if (rekord.dopasowania.tytuly === tytul && adres === importTerminu.znajdzAdresTerminu(tytul)) location.assign(adres);
      }));

      function pokazPowiazania() {
        if (!powiazania) return;
        powiazania.textContent = Object.values(rekord.dopasowania).filter(Boolean)
          .map(kandydat => `${kandydat.nazwa} (ID ${kandydat.identyfikator})`).join(" · ");
        otworzTermin.hidden = rekord !== rekordAktywny || !rekord.dopasowania.tytuly ||
          typeof globalThis.AsystentCRM.zrodloDopasowan?.odnosnikTerminu !== "function";
      }

      const formularzTerminu = globalThis.AsystentFormularzTerminu;
      let plan;
      let wskazowka, przygotuj, zastosuj, stanFormularza, zmiany;
      let sprawdzZapis, potwierdzDuplikaty, listaDuplikatow;
      if (formularzTerminu) {
        const sekcjaCrm = dodajSekcje("formularz-crm", karta);
        dodaj(sekcjaCrm, "summary", "Uzupełnij nowy termin w CRM");
        wskazowka = dodaj(sekcjaCrm, "p");
        if (pamiec) {
          const powiazRecznie = przycisk(sekcjaCrm, "Potwierdzam tytuł bieżącego formularza");
          powiazRecznie.addEventListener("click", () => void zrob(async () => {
            if (rekord !== rekordAktywny || oczekujeNaWynik() || wynik.hidden) throw new Error("Rozpocznij import tego wiersza.");
            const termin = formularzTerminu.rozpoznajNowyTermin();
            if (!termin) throw new Error("Otwórz nowy termin właściwego szkolenia w CRM.");
            if (rekord.dopasowania.tytuly && rekord.dopasowania.tytuly.identyfikator !== termin.identyfikator) {
              throw new Error("Formularz dotyczy innego tytułu. Wybierz tytuł ponownie w wyszukiwarce.");
            }
            rekord.dopasowania.tytuly = { identyfikator: termin.identyfikator, nazwa: rekord.pola.tytul };
            await zapiszRekord(rekord, { etap: "formularz" });
            uniewaznijPlan();
            pokazPowiazania();
          }));
        }
        const etykietaZastapienia = dodaj(sekcjaCrm, "label");
        const zastap = dodaj(etykietaZastapienia, "input");
        zastap.type = "checkbox";
        etykietaZastapienia.append(" Pokaż także propozycje zastąpienia wpisanej miejscowości, rekordów lub typu.");
        zastap.addEventListener("change", uniewaznijPlan);
        przygotuj = dodaj(sekcjaCrm, "button", "Potwierdzam szkolenie — sprawdź formularz");
        przygotuj.type = "button";
        stanFormularza = dodaj(sekcjaCrm, "p");
        stanFormularza.setAttribute("role", "status");
        zmiany = dodaj(sekcjaCrm, "ul");
        zastosuj = dodaj(sekcjaCrm, "button", "Uzupełnij wskazane pola");
        zastosuj.type = "button";
        zastosuj.hidden = true;
        if (pamiec) {
          sprawdzZapis = przycisk(sekcjaCrm, "Zweryfikuj formularz do zapisu");
          sprawdzZapis.hidden = true;
          listaDuplikatow = dodaj(sekcjaCrm, "ul");
          const etykieta = dodaj(sekcjaCrm, "label");
          potwierdzDuplikaty = dodaj(etykieta, "input");
          potwierdzDuplikaty.type = "checkbox";
          etykieta.append(" Sprawdziłem wskazane terminy w CRM i potwierdzam dodanie osobnego terminu.");
          etykieta.hidden = true;
          sprawdzZapis.addEventListener("click", () => void zrob(zweryfikujZapis));
        }

        function daneFormularza() {
          const proces = rekord === rekordAktywny;
          return {
            data: rekord.ocena.termin, dataDo: rekord.dataDo || rekord.ocena.koniec, miasto: rekord.ocena.miasto, typ: rekord.pola.typ,
            uwagi: przygotujUwagi(rekord.ocena, rekord.uwagi), zastap: zastap.checked, proces,
            identyfikatorSzkolenia: rekord.dopasowania.tytuly?.identyfikator,
            identyfikatorKlienta: rekord.dopasowania.klienci?.identyfikator,
            identyfikatorTrenera: rekord.dopasowania.trenerzy?.identyfikator
          };
        }

        function aktualnyFormularz(poprzedni, dane) {
          if (rekord !== rekordAktywny || !karta.isConnected || wynik.hidden || Object.keys(rekord.ocena.bledy).length ||
              JSON.stringify(daneFormularza()) !== JSON.stringify(dane) ||
              !formularzTerminu.czyTenSamTermin(poprzedni, formularzTerminu.rozpoznajNowyTermin())) {
            throw new Error("Dane importu lub formularz CRM zmieniły się. Przygotuj ponownie.");
          }
          const pozostale = formularzTerminu.przygotujUzupelnienieTerminu(dane);
          if (pozostale.operacje.length || pozostale.blokady.length || !poprzedni.formularz.checkValidity()) {
            throw new Error("Zweryfikuj powiązania, daty i wymagane pola oryginalnego formularza CRM.");
          }
        }

        let sprawdzoneDuplikaty;
        async function zweryfikujZapis() {
          if (oczekujeNaWynik() || rekord !== rekordAktywny) return;
          uzbrojony = undefined;
          const dane = daneFormularza();
          const termin = formularzTerminu.przygotujUzupelnienieTerminu(dane).termin;
          const sprawdz = () => aktualnyFormularz(termin, dane);
          sprawdz();
          const zapis = { identyfikatorSzkolenia: dane.identyfikatorSzkolenia, identyfikatorKlienta: dane.identyfikatorKlienta,
            identyfikatorTrenera: dane.identyfikatorTrenera, data: dane.data, dataDo: dane.dataDo, grupa: rekord.ocena.grupa,
            dokument: importTerminu.dokument };
          const kandydaci = await importTerminu.sprawdzDuplikaty(zapis);
          sprawdz();
          const klucz = JSON.stringify([zapis, kandydaci]);
          const wymagaDecyzji = kandydaci === undefined || kandydaci.length > 0;
          if (sprawdzoneDuplikaty !== klucz || !potwierdzDuplikaty.checked) {
            sprawdzoneDuplikaty = klucz;
            listaDuplikatow.replaceChildren();
            if (!kandydaci) dodaj(listaDuplikatow, "li", "Brak podłączonej listy terminów. Sprawdź istniejące terminy tego szkolenia w CRM.");
            for (const kandydat of kandydaci ?? []) {
              dodaj(listaDuplikatow, "li", `Termin ID ${kandydat.identyfikator} · ${kandydat.data} · ${kandydat.powod}`);
            }
            potwierdzDuplikaty.parentElement.hidden = !wymagaDecyzji;
            potwierdzDuplikaty.checked = false;
            if (wymagaDecyzji) {
              stanFormularza.textContent = "Sprawdź możliwe duplikaty i potwierdź decyzję.";
              return;
            }
          }
          const przyciskiZapisu = [...document.querySelectorAll("a#todo_del")];
          const przyciskZapisu = przyciskiZapisu.length === 1 ? przyciskiZapisu[0] : null;
          const zwyklyZapis = [...termin.formularz.elements].some(pole => pole.type === "submit" && !pole.matches(":disabled"));
          if (!przyciskZapisu && !zwyklyZapis) throw new Error("Nie rozpoznano oryginalnej kontrolki zapisu CRM.");
          await zapiszRekord(rekord, { etap: "gotowy-do-zapisu", blad: "" });
          sprawdz();
          uzbrojony = { termin, sprawdz, zapis, przyciskZapisu };
          stanFormularza.textContent = "Formularz zweryfikowany. Użyj oryginalnego przycisku zapisu CRM.";
        }

        przygotuj.addEventListener("click", () => {
          uniewaznijPlan();
          if (zrodlo.value !== przeanalizowane || Object.keys(rekord.ocena.bledy).length || oczekujeNaWynik()) return;
          odnawiajWaznosc();
          try {
            const dane = daneFormularza();
            plan = formularzTerminu.przygotujUzupelnienieTerminu(dane);
            if (dane.proces) {
              dodaj(zmiany, "li", `Szkolenie: ${rekord.pola.tytul} (ID ${dane.identyfikatorSzkolenia})`);
              dodaj(zmiany, "li", `Klient: ${rekord.dopasowania.klienci?.nazwa || "do wyboru"} · Trener: ${rekord.dopasowania.trenerzy?.nazwa || "do wyboru"}`);
              dodaj(zmiany, "li", `Daty: ${dane.data} – ${dane.dataDo || "do wskazania"} · Miejscowość: ${dane.miasto || "do wpisania"} · Typ: ${dane.typ}`);
              dodaj(zmiany, "li", `Uwagi: ${dane.uwagi}`);
              sprawdzZapis.hidden = !!(plan.operacje.length || plan.blokady.length);
            }
            for (const { etykieta, opisPrzed, opisPo, po } of plan.operacje) {
              const przed = opisPrzed && etykieta !== "Uwagi" ? `${opisPrzed} → ` : "";
              dodaj(zmiany, "li", `${etykieta}: ${przed}${opisPo ?? (etykieta === "Typ szkolenia" ? rekord.pola.typ : po)}`);
            }
            for (const tekst of plan.komunikaty) dodaj(zmiany, "li", tekst);
            stanFormularza.textContent = plan.operacje.length ? "Sprawdź proponowane wartości." : "Brak zmian do zastosowania.";
            zastosuj.hidden = !plan.operacje.length;
          } catch (blad) { stanFormularza.textContent = blad.message; }
        });
        zastosuj.addEventListener("click", () => {
          if (!plan || zrodlo.value !== przeanalizowane || oczekujeNaWynik()) return;
          const zatwierdzony = plan;
          plan = undefined;
          zastosuj.hidden = true;
          odnawiajWaznosc();
          try {
            const liczba = formularzTerminu.uzupelnijTermin(zatwierdzony);
            const dalszy = formularzTerminu.przygotujUzupelnienieTerminu(zatwierdzony.dane);
            if (sprawdzZapis && zatwierdzony.dane.proces) sprawdzZapis.hidden = !!(dalszy.blokady.length || dalszy.operacje.length);
            stanFormularza.textContent = zatwierdzony.dane.proces ?
              `Uzupełniono pól: ${liczba}. ${dalszy.blokady.join(" ") || "Zweryfikuj formularz do zapisu."}` :
              `Uzupełniono pól: ${liczba}. Sprawdź formularz i zapisz ręcznie w CRM.`;
          } catch (blad) { stanFormularza.textContent = blad.message; }
        });
      }

      function uniewaznijPlan() {
        plan = undefined;
        if (rekord === rekordAktywny && !zapisTrwa) uzbrojony = undefined;
        if (sprawdzZapis) {
          sprawdzZapis.hidden = true;
          potwierdzDuplikaty.parentElement.hidden = true;
          potwierdzDuplikaty.checked = false;
          listaDuplikatow.replaceChildren();
        }
        if (!zastosuj) return;
        zastosuj.hidden = true;
        zmiany.replaceChildren();
        stanFormularza.textContent = "";
      }

      function odswiez() {
        const ocena = rekord.ocena = ocenSzkolenie(rekord.pola, rekord.potwierdzonyTrener);
        const gotowy = !Object.keys(ocena.bledy).length;
        if (rozpocznij) rozpocznij.disabled = !gotowy;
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
            wskazowka.textContent += pamiec ? " Rozpocznij import przed przejściem do innego widoku CRM." :
              " Jeśli przejście do nowego terminu przeładuje stronę, wklej tabelkę ponownie w formularzu.";
          }
          przygotuj.disabled = !gotowy || (!!pamiec && rekord !== rekordAktywny) || oczekujeNaWynik();
        }
      }
      function odswiezPoEdycji() {
        generacjaWyszukiwania++;
        listy.replaceChildren();
        stanWyszukiwania.textContent = "";
        for (const [rodzaj, pole] of [["tytuly", "tytul"], ["klienci", "klient"], ["trenerzy", "trener"]]) {
          if (rekord.poprzedniePola?.[pole] !== rekord.pola[pole] ||
              (pole === "trener" && !rekord.potwierdzonyTrener && dopasowania.wyodrebnijNazwisko(rekord.pola.trener).includes(" "))) {
            delete rekord.dopasowania[rodzaj];
          }
        }
        rekord.poprzedniePola = { ...rekord.pola };
        pokazPowiazania();
        if (rekord === rekordAktywny) void zapiszRekord(rekord, { etap: "dopasowania", blad: "" }).catch(blad => {
          komunikatOperacji.textContent = blad.message;
        });
        uniewaznijPlan();
        odswiez();
        podsumuj();
        odnawiajWaznosc();
      }
      rekord.poprzedniePola = { ...rekord.pola };
      pokazPowiazania();
      odswiez();
      return karta;
    }

    zrodlo.addEventListener("input", () => { podsumuj(); odnawiajWaznosc(); });
    element("szkolenia-analizuj").addEventListener("click", () => {
      if (zrodlo.value === przeanalizowane) {
        podsumuj();
        odnawiajWaznosc();
        return;
      }
      if (rekordAktywny && !oczekujeNaWynik()) {
        rekordAktywny = uzbrojony = undefined;
        pokazOperacje();
      }
      const tabela = odczytajTabeleSzkolen(zrodlo.value);
      const podpis = (rekord, pola) => JSON.stringify([rekord.oryginal.wejscie, kolumny.map(([klucz]) => pola?.[klucz])]);
      const poprzednie = new Map(), nowe = new Set(), powtorzone = new Set();
      for (const rekord of rekordy) {
        const klucz = podpis(rekord, rekord.wejscie);
        if (poprzednie.has(klucz)) powtorzone.add(klucz);
        poprzednie.set(klucz, rekord);
      }
      for (const rekord of tabela.rekordy) {
        const klucz = podpis(rekord, rekord.pola);
        if (nowe.has(klucz)) powtorzone.add(klucz);
        nowe.add(klucz);
      }
      przeanalizowane = zrodlo.value;
      bledy = tabela.bledy;
      rekordy = tabela.rekordy.map(rekord => {
        const klucz = podpis(rekord, rekord.pola);
        const poprzedni = !powtorzone.has(klucz) && poprzednie.get(klucz);
        if (poprzedni) {
          poprzedni.oryginal = rekord.oryginal;
          return poprzedni;
        }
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
    element("szkolenia-wyczysc").addEventListener("click", () => {
      if (oczekujeNaWynik()) return;
      if (rekordAktywny) {
        rekordAktywny = uzbrojony = undefined;
        pokazOperacje();
      }
      wyczysc("Dane podglądu usunięte.");
    });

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
