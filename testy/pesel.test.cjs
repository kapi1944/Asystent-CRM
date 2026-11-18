"use strict";
const { test: testuj } = require("node:test");
const sprawdz = require("node:assert/strict");
const pliki = require("node:fs");
const sciezka = require("node:path");
const kryptografia = require("node:crypto");
const przygotowanie = require("../narzedzia/przygotuj-slowniki-pesel.cjs");
const { przygotujSilnik } = require("./pesel-pomiary.cjs");
const katalog = sciezka.resolve(__dirname, "..");
const silnik = require("../uczestnicy.js");
const slowniki = require("../slowniki-pesel.js");
const przygotuj = tekst => silnik.rozwiazListe(silnik.parsujListe(tekst).osoby);

testuj("PESEL: integralność indeksu i komplet sześciu oficjalnych CSV", () => {
  const folder = sciezka.join(katalog, "dane-pesel", slowniki.wersja);
  const metadane = JSON.parse(pliki.readFileSync(sciezka.join(folder, "zrodla.json"), "utf8"));
  const rozmiary = JSON.parse(pliki.readFileSync(sciezka.join(folder, "rozmiary.json"), "utf8"));
  sprawdz.equal(metadane.zasoby.length, 6);
  sprawdz.deepEqual(metadane.zasoby.map(zasob => zasob.rodzaj).sort(), ["drugie", "drugie", "nazwiska", "nazwiska", "pierwsze", "pierwsze"]);
  sprawdz.ok(metadane.zbiory.every(zbior => zbior.dane.license_name === "CC0 1.0"));
  sprawdz.ok(metadane.zasoby.every(zasob => new URL(zasob.adres).hostname === "api.dane.gov.pl" && !/wojew/i.test(zasob.tytul)));
  sprawdz.equal(kryptografia.createHash("sha256").update(pliki.readFileSync(sciezka.join(katalog, "slowniki-pesel-dane.js"))).digest("hex"), rozmiary.sha256);
  sprawdz.ok(rozmiary.indeksBajty < rozmiary.przedOptymalizacjaBajty);
});

testuj("PESEL: CSV obsługuje BOM, cytowanie i scala normalizowane duplikaty", () => {
  const wynik = przygotowanie.walidujCSV(Buffer.from('\uFEFFIMIĘ_PIERWSZE;PŁEĆ;LICZBA_WYSTĄPIEŃ\r\n"ÉWA";KOBIETA;2\r\n"Éwa";KOBIETA;3\r\n'), "pierwsze");
  sprawdz.equal(wynik.hasla.get("éwa"), 5);
  sprawdz.equal(wynik.wiersze, 2);
  sprawdz.deepEqual(przygotowanie.odczytajCSV('hasło,liczba\n"a""b",2\n'), [["hasło", "liczba"], ['a"b', "2"]]);
});

testuj("PESEL: odrzuca uszkodzony CSV, zły schemat, liczby, UTF-8 i podział wojewódzki", () => {
  for (const tekst of ['IMIĘ_PIERWSZE,LICZBA_WYSTĄPIEŃ\nJan,abc', 'IMIĘ_PIERWSZE,LICZBA_WYSTĄPIEŃ\nJan,1',
    'IMIĘ_PIERWSZE,LICZBA_WYSTĄPIEŃ\n"Jan,2', 'IMIĘ_PIERWSZE,LICZBA_WYSTĄPIEŃ\nJan,2,dodatkowa',
    'NAZWISKO AKTUALNE,WOJEWÓDZTWO,LICZBA\nNowak,Mazowieckie,2', 'IMIĘ_PIERWSZE,LICZBA_WYSTĄPIEŃ\n']) {
    sprawdz.throws(() => przygotowanie.walidujCSV(Buffer.from(tekst), "pierwsze"));
  }
  sprawdz.throws(() => przygotowanie.walidujCSV(Buffer.from([255]), "pierwsze"));
});

testuj("PESEL: wybiera najnowsze CSV ogólnopolskie i odrzuca niejednoznaczne wydania", () => {
  const zasob = (id, odmiana, data, wojewodztwo = "") => ({ id, attributes: { title: `Nazwiska ${odmiana} ${wojewodztwo}`, data_date: data, csv_download_url: "https://api.dane.gov.pl/test.csv" } });
  const zasoby = [zasob("1", "męskie", "2025-01-20"), zasob("2", "męskie", "2026-01-20"), zasob("3", "żeńskie", "2026-01-20"), zasob("4", "męskie", "2027-01-20", "wg województwa")];
  sprawdz.deepEqual(przygotowanie.wybierzZasoby(zasoby, 1681).map(zasob => zasob.id), ["2", "3"]);
  sprawdz.throws(() => przygotowanie.wybierzZasoby([...zasoby, zasob("5", "męskie", "2026-01-20")], 1681));
  sprawdz.throws(() => przygotowanie.wybierzZasoby([], 1667));
});

testuj("PESEL: pełny słownik rozpoznaje imiona spoza dawnego podręcznego zestawu", () => {
  for (const imie of ["Dorian", "Olaf", "Żaneta", "Krystyna", "Łukasz"]) {
    const osoba = przygotuj(`Kowalski ${imie}`)[0];
    sprawdz.equal(osoba.firstName, imie);
    sprawdz.equal(osoba.kolejnoscPotwierdzona, true);
  }
  sprawdz.ok(slowniki.pierwsze("Jan") > 100000);
  sprawdz.equal(slowniki.pierwsze("PAWEŁ"), slowniki.pierwsze("Paweł"));
  sprawdz.notEqual(slowniki.pierwsze("Paweł"), slowniki.pierwsze("Pawel"));
});

testuj("PESEL: nazwiska i drugie imiona poprawiają podział, zachowują remis do decyzji", () => {
  for (const nazwa of ["Anna Maria Czartoryska", "Czartoryska Anna Maria"]) {
    const osoba = przygotuj(nazwa)[0];
    sprawdz.deepEqual([osoba.firstName, osoba.lastName, osoba.kolejnoscPotwierdzona], ["Anna Maria", "Czartoryska", true]);
  }
  const osoba = przygotuj("Anna Maria Nowak")[0];
  sprawdz.ok(osoba.kandydaturyPESEL.length > 1);
  sprawdz.equal(silnik.ocenImport([osoba], [])[0].stan, "kolejnosc");
  sprawdz.equal(przygotuj("Kowalski Jan\nNowak Anna\nWiśniewski Piotr\nAdam Marek")[3].kolejnoscPotwierdzona, false);
});

testuj("PESEL: indeksy są dekodowane na żądanie, bez dostępu do sieci i zapisów uczestników", () => {
  const otoczenie = przygotujSilnik(sciezka.join(katalog, "slowniki-pesel-dane.js"));
  const lokalne = otoczenie.AsystentCRMSlownikiPESEL;
  sprawdz.equal(lokalne.stanPamieci().nazwiska, 0);
  lokalne.pierwsze("Jan");
  sprawdz.equal(lokalne.stanPamieci().nazwiska, 0);
  lokalne.nazwisko("Kowalski");
  sprawdz.equal(lokalne.stanPamieci().nazwiska, 1);
  const przed = JSON.stringify(otoczenie.AsystentCRMDanePESEL);
  const modul = otoczenie.AsystentCRM;
  const crm = modul.rozwiazListe(modul.parsujListe("Jan Kowalski").osoby);
  const zapisCRM = JSON.stringify(crm);
  const osoby = modul.rozwiazListe(modul.parsujListe("Nowyuczestnikxyz Nazwiskoxyz").osoby);
  modul.ocenImport(osoby, crm);
  sprawdz.equal(JSON.stringify(otoczenie.AsystentCRMDanePESEL), przed);
  sprawdz.equal(JSON.stringify(crm), zapisCRM);
  sprawdz.equal(typeof otoczenie.fetch, "undefined");
});

testuj("PESEL: ręczna kolejność nie potwierdza kilku możliwych granic nieznanego nazwiska", () => {
  for (const [tekst, kolejnosc] of [["Jan van der Beekxyz", "imie-nazwisko"], ["Nazwiskoxyz Jan Adam", "nazwisko-imie"]]) {
    const osoby = silnik.rozwiazListe(silnik.parsujListe(tekst).osoby, kolejnosc);
    sprawdz.equal(osoby[0].kolejnoscPotwierdzona, false);
    sprawdz.equal(silnik.ocenImport(osoby, [])[0].stan, "kolejnosc");
  }
  const jawne = silnik.rozwiazListe(silnik.parsujListe("Jan\tvan der Beekxyz").osoby, "imie-nazwisko")[0];
  sprawdz.equal(jawne.kolejnoscPotwierdzona, true);
  sprawdz.equal(jawne.lastName, "van der Beekxyz");
});
