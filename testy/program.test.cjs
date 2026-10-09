"use strict";
const testuj = require("node:test");
const sprawdz = require("node:assert/strict");
const { parsujProgram, rozpoznajCzas } = require("../program-parser.js");
const { utworzAdapterDrukow, rodzajeDrukow } = require("../dokumenty.js");

testuj("Parser: sekcje, moduły, numeracja, listy i czas", () => {
  const program = parsujProgram("Komunikacja\nCel szkolenia: Rozwój\nCele szczegółowe:\n- Wiedza\nGrupa docelowa: Kadra\nLiczba godzin: 2 godziny\n1. Wstęp 9.00 - 10.30\n1.1 Rozmowa\n1.1.1 Ćwiczenie\n  • Praktyka\n* Podsumowanie\nPrzerwa 15 min\nMetody pracy: Warsztat\nMateriały: Skrypt\nProwadzący: Jan");
  sprawdz.equal(program.tytul, "Komunikacja");
  const modul = program.bloki.find(blok => blok.tytul.startsWith("1."));
  sprawdz.equal(modul.godziny, "09:00–10:30");
  sprawdz.deepEqual(modul.punkty.map(punkt => punkt.poziom), [0, 1, 1, 0]);
  sprawdz.equal(program.bloki.find(blok => blok.tytul.startsWith("Przerwa")).czas, "15");
  sprawdz.equal(program.bloki.find(blok => blok.tytul === "Materiały").opis, "Skrypt");
});
testuj("Parser zachowuje oryginał, nierozpoznane akapity i tekst po punktach", () => {
  const tekst = "Tytuł\r\nModuł 1\nNieznana uwaga\n\nDalszy akapit\n- Punkt\n  Nierozpoznana kontynuacja\n\nKoniec <script>";
  const program = parsujProgram(tekst);
  const modul = program.bloki.find(blok => blok.rodzaj === "modul");
  sprawdz.equal(program.zrodlo, tekst);
  sprawdz.equal(modul.opis, "Nieznana uwaga\n\nDalszy akapit");
  sprawdz.equal(modul.punkty[1].tekst, "  Nierozpoznana kontynuacja");
  sprawdz.equal(modul.punkty[2].tekst, "");
  sprawdz.equal(modul.punkty[3].tekst, "Koniec <script>");
});
testuj("Czas: zakresy godzin i minuty/godziny", () => {
  sprawdz.equal(rozpoznajCzas("09:00–10:30").godziny, "09:00–10:30");
  for (const [tekst, minuty] of [["45 min", 45], ["90 minut", 90], ["2 godziny", 120], ["1,5 godziny", 90]]) sprawdz.equal(rozpoznajCzas(tekst).minuty, minuty);
  sprawdz.equal(rozpoznajCzas("29:00–30:00").godziny, "");
});
testuj("Adapter: trzy druki, logo GÓRA/DÓŁ i kolejność zbiorcza bez DOM CRM", () => {
  const wywolania = [];
  const adapter = utworzAdapterDrukow(kontrolka => kontrolka.dostepna);
  for (const rodzaj of rodzajeDrukow) for (const wariant of ["", ":gora", ":dol"]) {
    const klucz = rodzaj.klucz + wariant;
    adapter.przypisz(klucz, { dostepna: true, click() { wywolania.push(klucz); } });
    sprawdz.match(adapter.wykonaj(klucz), /wywołano/);
  }
  sprawdz.equal(wywolania.length, 9);
  wywolania.length = 0;
  adapter.wszystkie("dol");
  sprawdz.deepEqual(wywolania, ["lista:dol", "ankieta:dol", "karta:dol"]);
});
testuj("Adapter kontynuuje po brakującym druku i błędzie; odrzuca nieaktualne kontrolki", () => {
  const wywolania = [];
  const adapter = utworzAdapterDrukow(kontrolka => kontrolka.dostepna);
  adapter.przypisz("lista:gora", { dostepna: true, click() { throw new Error(); } });
  adapter.przypisz("karta:gora", { dostepna: true, click() { wywolania.push("karta"); } });
  const wyniki = adapter.wszystkie("gora");
  sprawdz.match(wyniki[0], /błąd/); sprawdz.match(wyniki[1], /niedostępna/);
  sprawdz.deepEqual(wywolania, ["karta"]);
  adapter.przypisz("karta", { dostepna: false, click() { throw new Error(); } });
  sprawdz.match(adapter.wykonaj("karta"), /niedostępna/);
  adapter.wyczysc(); sprawdz.match(adapter.wykonaj("karta:gora"), /niedostępna/);
});
testuj("Service worker otwiera lokalny generator i odrzuca wiadomości spoza CRM", async () => {
  const pliki = require("node:fs");
  const maszyna = require("node:vm");
  let obsluz;
  const karty = [];
  maszyna.runInNewContext(pliki.readFileSync(require("node:path").join(__dirname, "../tlo.js"), "utf8"), {
    URL, chrome: { runtime: { id: "test", getURL: nazwa => "chrome-extension://test/" + nazwa, onMessage: { addListener: funkcja => { obsluz = funkcja; } } }, tabs: { create: async karta => { karty.push(karta.url); } } }
  });
  const wiadomosc = { akcja: "otworzGeneratorProgramu" };
  obsluz(wiadomosc, { id: "test", tab: { url: "https://inna.test/" } }, () => {});
  sprawdz.equal(karty.length, 0);
  const wynik = await new Promise(odpowiedz => obsluz(wiadomosc, { id: "test", tab: { url: "https://crm-semper.pl/cmr/wavepanel/" } }, odpowiedz));
  sprawdz.equal(wynik.otwarto, true);
  sprawdz.deepEqual(karty, ["chrome-extension://test/program-generator.html"]);
});
