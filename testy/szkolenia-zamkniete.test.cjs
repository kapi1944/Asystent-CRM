"use strict";
const testuj = require("node:test");
const sprawdz = require("node:assert/strict");
require("../uczestnicy.js");
require("../zgloszenia.js");
const { odczytajTabeleSzkolen, ocenSzkolenie, przygotujUwagi, domyslnyTypSzkolenia, uruchomImportSzkolen } = require("../szkolenia-zamkniete.js");

const naglowki = ["Termin szkolenia", "email AGATA", "Kiedy nas wybrali?", "Grupa", "Dla kogo?", "Miasto", "Gdzie?", "Trener",
  "Tytuł", "Materiały online czy druk", "Ilość osób", "Data wysyłki paczki / online w CRM", "Wysyła", "Kontakt", "Cena netto"];
const przyklad = ["26.10.2026", "agata@example.test", "", "1/2", "Pełna nazwa sp. z o.o.", "Gorzów Wlkp.", "",
  "Potok 1400 semper", "Szkolenie z zarządzania", "druk", "30", "", "", "Anna Żak<br>+48 123 456 789<BR />anna@example.test", "1 400,00 zł"];
const tsv = wiersz => wiersz.join("\t");
const markdown = wiersz => "| " + wiersz.join(" | ") + " |";
const zTypem = pola => ({ ...pola, typ: domyslnyTypSzkolenia });

testuj("TSV bez nagłówka odczytuje przykładowe wartości i zachowuje pełne źródło", () => {
  const { rekordy: [rekord], bledy } = odczytajTabeleSzkolen(tsv(przyklad));
  sprawdz.deepEqual(bledy, []);
  sprawdz.deepEqual(rekord.oryginal.komorki, przyklad);
  sprawdz.equal(rekord.pola.klient, przyklad[4]);
  sprawdz.equal(rekord.pola.miejsce, "");
  sprawdz.equal(rekord.pola.kontakt, "Anna Żak\n+48 123 456 789\nanna@example.test");
  sprawdz.equal(rekord.pola.cena, przyklad[14]);
  sprawdz.deepEqual(ocenSzkolenie(zTypem(rekord.pola)), {
    bledy: {}, termin: "2026-10-26", grupa: "Grupa 1 z 2", miasto: "Gorzów Wielkopolski", trener: "Potok", liczba: 30
  });
});

testuj("TSV obsługuje wielowierszowe cytowanie, tabulatory, cudzysłowy i identycznych klientów", () => {
  const wielowierszowy = [...przyklad];
  wielowierszowy[13] = '"Anna ""Żak""\r\n123\t456"';
  wielowierszowy[14] = "";
  const { rekordy, bledy } = odczytajTabeleSzkolen([naglowki, wielowierszowy, przyklad].map(tsv).join("\r\n"));
  sprawdz.deepEqual(bledy, []);
  sprawdz.equal(rekordy.length, 2);
  sprawdz.equal(rekordy[0].pola.kontakt, 'Anna "Żak"\n123\t456');
  sprawdz.equal(rekordy[0].pola.cena, "");
  sprawdz.equal(rekordy[1].oryginal.numer, 4);
  sprawdz.equal(rekordy[0].pola.klient, rekordy[1].pola.klient);
});

testuj("Markdown obsługuje pogrubienie, wyrównanie, pionową kreskę w polu i zmianę kolejności z nagłówkiem", () => {
  const odwroc = wiersz => [...wiersz].reverse();
  const komorki = [...przyklad];
  komorki[8] = "**Szkolenie** \\| część II";
  komorki[6] = "Sala A<br>Sala B";
  const wejscie = [odwroc(naglowki).map(etykieta => `**${etykieta}**`), naglowki.map(() => ":---:"), odwroc(komorki)].map(markdown).join("\n");
  const { rekordy: [rekord], bledy } = odczytajTabeleSzkolen(wejscie);
  sprawdz.deepEqual(bledy, []);
  sprawdz.equal(rekord.pola.tytul, "Szkolenie | część II");
  sprawdz.equal(rekord.pola.miejsce, "Sala A\nSala B");
  sprawdz.equal(rekord.pola.termin, "26.10.2026");
  sprawdz.equal(odczytajTabeleSzkolen(markdown(komorki)).rekordy[0].pola.tytul, rekord.pola.tytul);
});

testuj("Niepełne, nadmiarowe i źle cytowane wiersze nie przechodzą dalej", () => {
  const uszkodzony = [...przyklad];
  uszkodzony[13] = '"niedomknięty';
  const tabela = odczytajTabeleSzkolen([przyklad.slice(0, -1), [...przyklad, ""], uszkodzony, przyklad].map(tsv).join("\n"));
  sprawdz.equal(tabela.rekordy.length, 1);
  sprawdz.match(tabela.bledy[0], /Wiersz 1.*14/);
  sprawdz.match(tabela.bledy[1], /Wiersz 2.*16/);
  sprawdz.match(tabela.bledy[2], /Wiersz 3.*cytowanie/);
  const naglowkiZDuplikatem = [...naglowki.slice(0, -1), "Kontakt"];
  const odrzucona = odczytajTabeleSzkolen([naglowkiZDuplikatem, przyklad].map(tsv).join("\n"));
  sprawdz.equal(odrzucona.rekordy.length, 0);
  sprawdz.match(odrzucona.bledy[0], /Nagłówki/);
});

testuj("Walidacja daty, grup i liczebności blokuje błędy bez zgadywania miejscowości", () => {
  const [rekord] = odczytajTabeleSzkolen(tsv(przyklad)).rekordy;
  const pola = zTypem(rekord.pola);
  const ocena = ocenSzkolenie({ ...pola, termin: "31.02.2026", grupa: "3/2", liczba: "30,5", miasto: "Nowa Wlkp." });
  sprawdz.deepEqual(Object.keys(ocena.bledy), ["termin", "grupa", "liczba"]);
  sprawdz.equal(ocena.miasto, "Nowa Wlkp.");
  for (const grupa of ["1/2", "2/2", "1/1"]) sprawdz.equal(ocenSzkolenie({ ...pola, grupa }).grupa, `Grupa ${grupa.replace("/", " z ")}`);
  for (const grupa of ["0/2", "1/0", "1/-2", "1/9007199254740993"]) sprawdz.ok(ocenSzkolenie({ ...pola, grupa }).bledy.grupa);
});

testuj("Nazwisko z łącznikiem pozostaje całe, a fraza ze spacją wymaga potwierdzenia", () => {
  const [rekord] = odczytajTabeleSzkolen(tsv(przyklad)).rekordy;
  const pola = zTypem(rekord.pola);
  sprawdz.equal(ocenSzkolenie({ ...pola, trener: "Żak-Kowalska 1400 sD SeMpEr IiSt" }).trener, "Żak-Kowalska");
  const wieloczlonowe = { ...pola, trener: "de la Cruz IIST" };
  sprawdz.ok(ocenSzkolenie(wieloczlonowe).bledy.trener);
  sprawdz.equal(ocenSzkolenie(wieloczlonowe, true).trener, "de la Cruz");
  sprawdz.equal(ocenSzkolenie(wieloczlonowe, true).bledy.trener, undefined);
  sprawdz.ok(ocenSzkolenie({ ...pola, trener: "123 SD" }, true).bledy.trener);
});

testuj("Podgląd uwag jest idempotentny i nie tworzy uczestników ani danych zapisu CRM", () => {
  const [rekord] = odczytajTabeleSzkolen(tsv(przyklad)).rekordy;
  const pola = Object.freeze(zTypem(rekord.pola));
  const ocena = ocenSzkolenie(pola);
  const uwagi = przygotujUwagi(ocena, "Sprawdzić dostępność sali.");
  sprawdz.equal(uwagi, "!! UWAGA !! - dodane z tabelki\nUpewnij się czy dane są aktualne!\n\nGrupa 1 z 2\nPlanowana liczba uczestników: 30\n\nSprawdzić dostępność sali.");
  sprawdz.equal(przygotujUwagi(ocena, uwagi), uwagi);
  sprawdz.deepEqual(Object.keys(ocena), ["bledy", "termin", "miasto", "trener", "grupa", "liczba"]);
  sprawdz.equal(pola.kontakt, "Anna Żak\n+48 123 456 789\nanna@example.test");
  sprawdz.equal(pola.cena, "1 400,00 zł");
  sprawdz.equal(pola.emailAgaty, przyklad[1]);
});

testuj("Panel edytuje wyłącznie podgląd, a zapis dotyczy tylko oddzielnego ustawienia", async () => {
  class Kontrolka extends EventTarget {
    dataset = {};
    dzieci = [];
    value = "";
    append(...dzieci) { this.dzieci.push(...dzieci); }
    replaceChildren() { this.dzieci = []; }
    setAttribute() {}
  }
  const kontrolki = new Map();
  const element = identyfikator => {
    if (!kontrolki.has(identyfikator)) kontrolki.set(identyfikator, new Kontrolka());
    return kontrolki.get(identyfikator);
  };
  const zmien = (pole, wartosc, zdarzenie = "input") => {
    pole.value = wartosc;
    pole.dispatchEvent(new Event(zdarzenie));
  };
  const kliknij = identyfikator => element(identyfikator).dispatchEvent(new Event("click"));
  const znajdz = (wezel, identyfikator) => wezel?.id === identyfikator ? wezel : wezel?.dzieci?.map(dziecko => znajdz(dziecko, identyfikator)).find(Boolean);
  const zapisy = [];
  const poprzedniDokument = globalThis.document;
  const poprzedniChrome = globalThis.chrome;
  globalThis.document = { createElement: () => new Kontrolka() };
  globalThis.chrome = { storage: { local: { get: async () => ({ asystentDomyslnyTypSzkolenia: "Otwarte" }) }, onChanged: { addListener() {} } } };
  try {
    uruchomImportSzkolen(element, (...zapis) => zapisy.push(zapis));
    await Promise.resolve();
    const zrodlo = element("szkolenia-zrodlo");
    const wynik = element("szkolenia-wynik");
    zmien(zrodlo, tsv(["31.02.2026", ...przyklad.slice(1)]));
    kliknij("szkolenia-analizuj");
    sprawdz.match(element("szkolenia-status").textContent, /0 z 1/);
    sprawdz.equal(znajdz(wynik, "szkolenie-1-typ").value, "Otwarte");
    zmien(znajdz(wynik, "szkolenie-1-termin"), "2026-10-26");
    zmien(znajdz(wynik, "szkolenie-1-uwagi"), "Własna uwaga.");
    kliknij("szkolenia-analizuj");
    sprawdz.match(element("szkolenia-status").textContent, /1 z 1/);
    sprawdz.match(znajdz(wynik, "szkolenie-1-podglad").value, /Własna uwaga\.$/);
    sprawdz.match(zrodlo.value, /^31\.02\.2026/);
    sprawdz.deepEqual(zapisy, []);
    zmien(element("szkolenia-domyslny-typ"), "Zamknięte", "change");
    sprawdz.deepEqual(zapisy, [["asystentDomyslnyTypSzkolenia", "Zamknięte"]]);
  } finally {
    kliknij("szkolenia-wyczysc");
    globalThis.document = poprzedniDokument;
    globalThis.chrome = poprzedniChrome;
  }
  sprawdz.equal(element("szkolenia-zrodlo").value, "");
  sprawdz.deepEqual(element("szkolenia-wynik").dzieci, []);
});
