"use strict";
const { test: testuj } = require("node:test");
const sprawdz = require("node:assert/strict");
const silnik = require("../uczestnicy.js");
const przygotuj = (tekst, tryb = "auto", crm = []) => silnik.rozwiazListe(silnik.parsujListe(tekst).osoby, tryb, crm);

testuj("Numeracja listy nie zmienia pól, e-maila ani wykrywania duplikatów", () => {
  for (const tekst of ["1\tJan\tKowalski", "2.\tJan\tKowalski", "3  Jan\tKowalski", "4Jan\tKowalski", "5 Jan\tKowalski", "6 Jan Kowalski\t", "7. Jan Kowalski\t", "8) Jan Kowalski", "(9) Jan Kowalski", "[10] Jan Kowalski", "11 - Jan Kowalski", "11–Jan Kowalski", "12.\u00a0Jan Kowalski"]) {
    const wynik = silnik.parsujListe(tekst + "\tjan@example.pl");
    sprawdz.deepEqual(wynik.bledy, []);
    const osoba = silnik.rozwiazListe(wynik.osoby, "imie-nazwisko")[0];
    sprawdz.deepEqual([osoba.firstName, osoba.lastName, osoba.email], ["Jan", "Kowalski", "jan@example.pl"]);
    sprawdz.equal(osoba.wejscie, tekst + "\tjan@example.pl");
  }
  sprawdz.deepEqual(silnik.ocenImport(przygotuj("1Jan Kowalski\n2. Jan Kowalski"), []).map(wynik => wynik.stan), ["gotowy", "duplikat"]);
  sprawdz.equal(silnik.parsujListe("1. Jan Kowalski;2. Anna Nowak").osoby.length, 2);
  for (const tekst of ["123", "Jan 2 Kowalski", "1. Jan Kowalski2", "1. jan@example.pl"]) sprawdz.equal(silnik.parsujListe(tekst).bledy.length, 1);
});

testuj("Zamiana całych pól zachowuje e-mail, surowe dane i pozostałe rekordy", () => {
  const osoby = przygotuj("Anna Maria\tKamińska-Kołacz\tanna@example.pl\nKatarzyna\tAdamczyk", "imie-nazwisko");
  const poczatkowe = structuredClone(osoby);
  silnik.zamienImieNazwisko(osoby[0]);
  sprawdz.deepEqual([osoby[0].firstName, osoby[0].lastName], ["Kamińska-Kołacz", "Anna Maria"]);
  for (const pole of ["email", "wejscie", "wejscieZnormalizowane", "kolumnyNazwy"]) sprawdz.deepEqual(osoby[0][pole], poczatkowe[0][pole]);
  sprawdz.deepEqual(osoby[1], poczatkowe[1]);
  silnik.ocenImport(osoby, []);
  silnik.zamienImieNazwisko(osoby[0]);
  sprawdz.deepEqual(osoby, poczatkowe);
});

testuj("Zamiana unieważnia ręczne dopasowanie i ponownie ocenia aktualny CRM", () => {
  const osoby = przygotuj("Jan Kowalskii", "imie-nazwisko");
  osoby[0].decyzja = "ta-sama";
  const crm = przygotuj("Jan Kowalski", "imie-nazwisko");
  sprawdz.equal(silnik.ocenImport(osoby, crm)[0].stan, "istnieje");
  silnik.zamienImieNazwisko(osoby[0]);
  sprawdz.equal(osoby[0].decyzja, "");
  sprawdz.equal(silnik.ocenImport(osoby, crm)[0].stan, "mozliwy");
  silnik.zamienImieNazwisko(osoby[0]);
  sprawdz.deepEqual([osoby[0].firstName, osoby[0].lastName], ["Jan", "Kowalskii"]);
  sprawdz.equal(osoby[0].decyzja, "", "druga zamiana nie przywraca nieaktualnej decyzji CRM");
  sprawdz.equal(silnik.ocenImport(osoby, crm)[0].stan, "mozliwy");
  sprawdz.equal(silnik.ocenImport(osoby, przygotuj("Jan Kowalskii", "imie-nazwisko"))[0].stan, "istnieje");
});

testuj("TEST 1: Nazwisko Imię daje właściwe pola CRM", () => {
  sprawdz.deepEqual(przygotuj("Kowalski Jan\nNowak Anna\nZieliński Piotr", "nazwisko-imie").map(osoba => [osoba.firstName, osoba.lastName]),
    [["Jan", "Kowalski"], ["Anna", "Nowak"], ["Piotr", "Zieliński"]]);
});
testuj("TEST 2: Odwrócona nazwa obecna w CRM nie jest dodawana", () => {
  sprawdz.equal(silnik.ocenImport(przygotuj("Kowalski Jan"), przygotuj("Jan Kowalski"))[0].stan, "istnieje");
});
testuj("TEST 3: Dwie kolejności tej samej nazwy stanowią duplikat", () => {
  sprawdz.deepEqual(silnik.ocenImport(przygotuj("Jan Kowalski\nKowalski Jan"), []).map(wynik => wynik.stan), ["gotowy", "duplikat"]);
});
testuj("TEST 4: Niepewne AUTO blokuje import", () => {
  for (const nazwa of ["Adam Marek", "Marek Adam", "Nieznane Nazwisko", "Anna Maria Nowak"]) {
    sprawdz.equal(silnik.ocenImport(przygotuj(nazwa), [])[0].stan, "kolejnosc");
  }
});
testuj("Integracja: AUTO rozpoznaje dwa istniejące i dwóch nowych uczestników", () => {
  const crm = przygotuj("Jan Kowalski\nAnna Nowak");
  const lista = przygotuj("Kowalski Jan\nNowak Anna\nWiśniewski Piotr\nKaczmarek Maria");
  const wyniki = silnik.ocenImport(lista, crm);
  sprawdz.deepEqual(wyniki.map(wynik => wynik.stan), ["istnieje", "istnieje", "gotowy", "gotowy"]);
  sprawdz.deepEqual(wyniki.filter(wynik => wynik.stan === "gotowy").map(wynik => [wynik.osoba.firstName, wynik.osoba.lastName]),
    [["Piotr", "Wiśniewski"], ["Maria", "Kaczmarek"]]);
});
testuj("TEST 5: Swap jednego rekordu potwierdza jego kolejność", () => {
  const osoby = przygotuj("Adam Marek\nAnna Nowak");
  silnik.zamienImieNazwisko(osoby[0]);
  sprawdz.deepEqual(osoby.map(osoba => [osoba.firstName, osoba.lastName]), [["Marek", "Adam"], ["Anna", "Nowak"]]);
  sprawdz.equal(osoby[0].kolejnoscPotwierdzona, true);
});
testuj("TEST 6: Globalny swap zachowuje rekordy, e-mail i wejście bez parsera", () => {
  const osoby = przygotuj("Kowalski\tJan\tjan@example.pl\nNowak Anna", "imie-nazwisko");
  const pierwszy = osoby[0];
  osoby.forEach(silnik.zamienImieNazwisko);
  sprawdz.equal(osoby[0], pierwszy);
  sprawdz.deepEqual(osoby.map(osoba => [osoba.firstName, osoba.lastName]), [["Jan", "Kowalski"], ["Anna", "Nowak"]]);
  sprawdz.equal(osoby[0].email, "jan@example.pl");
});
testuj("Brakujący Piotr i jawne decyzje dla dopasowań fuzzy", () => {
  const crm = przygotuj("Jan Kowalski\nAnna Nowak");
  sprawdz.deepEqual(silnik.ocenImport(przygotuj("Kowalski Jan\nNowak Anna\nPiotr Zieliński"), crm).map(wynik => wynik.stan), ["istnieje", "istnieje", "gotowy"]);
  for (const nazwa of ["Kowalski Janek", "Jan Kowalskii"]) {
    const osoby = przygotuj(nazwa);
    sprawdz.equal(silnik.ocenImport(osoby, crm)[0].stan, "mozliwy");
    osoby[0].decyzja = "ta-sama";
    sprawdz.equal(silnik.ocenImport(osoby, crm)[0].stan, "istnieje");
    osoby[0].decyzja = "nowa";
    sprawdz.equal(silnik.ocenImport(osoby, crm)[0].stan, "gotowy");
    osoby[0].decyzja = "pomin";
    sprawdz.equal(silnik.ocenImport(osoby, crm)[0].stan, "pomin");
  }
});

testuj("Wspólny parser: tekst, TSV, NBSP, CRLF, spacje, polskie znaki i e-mail", () => {
  for (const tekst of ["Jan Kowalski", "Jan\tKowalski", "Jan\tKowalski\tjan@x.pl", "Jan Kowalski\tjan@x.pl", "\r\n  Jan\u00a0  Kowalski  \r\n\n"]) {
    const wynik = silnik.parsujListe(tekst);
    sprawdz.equal(wynik.osoby.length, 1); sprawdz.deepEqual(wynik.bledy, []);
    sprawdz.equal(wynik.osoby[0].nazwa, "Jan Kowalski");
    sprawdz.equal(wynik.osoby[0].email, tekst.includes("@") ? "jan@x.pl" : "");
  }
  sprawdz.equal(przygotuj("Paweł Żółć-Kowalski")[0].lastName, "Żółć-Kowalski");
});

testuj("Adres e-mail jest rozpoznawany przy pojedynczych spacjach i mieszanych separatorach", () => {
  for (const separator of [" ", "   ", "\t", "\u00a0"]) {
    const tekst = ["Paweł Hanus pawel.hanus@ts-interior.pl", "Michał Puzder michal.puzder@ts-interior.pl", "Tomasz Kulon biuro@ts-interior.pl"]
      .map(wiersz => wiersz.replaceAll(" ", separator)).join("\n");
    const wynik = silnik.parsujListe(tekst);
    sprawdz.deepEqual(wynik.bledy, []);
    const osoby = silnik.rozwiazListe(wynik.osoby, "imie-nazwisko");
    sprawdz.deepEqual(osoby.map(osoba => [osoba.firstName, osoba.lastName, osoba.email]), [
      ["Paweł", "Hanus", "pawel.hanus@ts-interior.pl"],
      ["Michał", "Puzder", "michal.puzder@ts-interior.pl"],
      ["Tomasz", "Kulon", "biuro@ts-interior.pl"]]);
    sprawdz.ok(silnik.ocenImport(osoby, []).every(wynik => wynik.stan === "gotowy"));
  }
  sprawdz.equal(przygotuj("Jan\tKowalski jan@x.pl", "imie-nazwisko")[0].email, "jan@x.pl");
  for (const tekst of ["Jan Kowalski jan@x", "Jan Kowalski jan@x.pl drugi@x.pl"]) {
    sprawdz.equal(silnik.parsujListe(tekst).bledy.length, 1);
  }
});

testuj("Jawne kolumny pozwalają rozdzielić oba człony imienia i nazwiska", () => {
  const osoba = przygotuj("Anna Maria\tNowak Kowalska\tanna@x.pl", "imie-nazwisko")[0];
  sprawdz.equal(osoba.firstName, "Anna Maria"); sprawdz.equal(osoba.lastName, "Nowak Kowalska");
  sprawdz.equal(silnik.ocenImport([osoba], [])[0].stan, "gotowy");
  sprawdz.equal(silnik.ocenImport(przygotuj("Anna Maria Nowak"), [])[0].stan, "kolejnosc");
});

testuj("Walidacja poprawionych rekordów blokuje błędny e-mail oraz pustą nazwę", () => {
  const osoba = przygotuj("Jan Kowalski")[0];
  osoba.email = "niepoprawny";
  sprawdz.equal(silnik.ocenImport([osoba], [])[0].stan, "bledny");
  osoba.email = ""; osoba.firstName = "";
  sprawdz.equal(silnik.ocenImport([osoba], [])[0].stan, "bledny");
  sprawdz.equal(silnik.parsujListe("Jan\tKowalski\tbrak-mail@").bledy.length, 1);
});

testuj("Tożsamość jest niezależna od kolejności, wielkości liter i odstępów", () => {
  const osoby = przygotuj("Jan Kowalski\nKowalski Jan\nJAN KOWALSKI\nJan   Kowalski");
  sprawdz.equal(new Set(osoby.map(osoba => osoba.tozsamosc)).size, 1);
  sprawdz.equal(osoby[1].wejscie, "Kowalski Jan");
});

testuj("Ręczne FIRST_LAST i LAST_FIRST mają pierwszeństwo przed dowodami CRM", () => {
  const crm = przygotuj("Jan Kowalski");
  for (const [tekst, tryb] of [["Jan\tKowalski", "imie-nazwisko"], ["Kowalski    Jan", "nazwisko-imie"]]) {
    const osoba = przygotuj(tekst, tryb, crm)[0];
    sprawdz.deepEqual([osoba.firstName, osoba.lastName], ["Jan", "Kowalski"]);
  }
  sprawdz.equal(przygotuj("Kowalski Jan", "imie-nazwisko", crm)[0].firstName, "Kowalski");
});

testuj("AUTO: jawne nagłówki kolumn rozstrzygają także wieloczłonowe pola", () => {
  const osoba = przygotuj("Nazwisko\tImię\tE-mail\nNowak Kowalska\tAnna Maria\tanna@x.pl")[0];
  sprawdz.deepEqual([osoba.firstName, osoba.lastName, osoba.orientacja], ["Anna Maria", "Nowak Kowalska", "LAST_FIRST"]);
  sprawdz.equal(silnik.ocenImport([osoba], [])[0].stan, "gotowy");
  sprawdz.equal(przygotuj("Imię\tNazwisko\nMarek\tAdam")[0].kolejnoscPotwierdzona, true);
});

testuj("AUTO: potwierdzone pola CRM rozstrzygają nazwę nieznaną słownikowi", () => {
  const crm = przygotuj("Olaf Testowy", "imie-nazwisko");
  const osoba = przygotuj("Testowy Olaf", "auto", crm)[0];
  sprawdz.deepEqual([osoba.firstName, osoba.lastName, osoba.orientacja], ["Olaf", "Testowy", "LAST_FIRST"]);
  sprawdz.equal(silnik.ocenImport([osoba], crm)[0].stan, "istnieje");
});

testuj("AUTO korzysta z PESEL i nie potwierdza nieznanych rekordów większością listy", () => {
  const osoby = przygotuj("Kowalski Jan\nNowak Anna\nWiśniewski Piotr\nTestowy Olaf");
  sprawdz.deepEqual([osoby[3].firstName, osoby[3].lastName], ["Olaf", "Testowy"]);
  sprawdz.ok(osoby.every(osoba => osoba.orientacja === "LAST_FIRST"));
  const literowka = przygotuj("Testowyy Olaf", "auto", przygotuj("Olaf Testowy", "imie-nazwisko"));
  sprawdz.equal(literowka[0].orientacja, "LAST_FIRST");
  sprawdz.equal(silnik.ocenImport(literowka, przygotuj("Olaf Testowy", "imie-nazwisko"))[0].stan, "mozliwy");
  sprawdz.equal(przygotuj("Kowalski Jan\nNowak Anna\nWiśniewski Piotr\nNierozpoznanex Nazwiskox")[3].orientacja, "AMBIGUOUS");
});

testuj("AUTO nie zgaduje z samych kolumn, sprzecznego CRM ani niepewnego podziału", () => {
  sprawdz.equal(przygotuj("Marek\tAdam")[0].orientacja, "AMBIGUOUS");
  const crm = [...przygotuj("Marek Adam", "imie-nazwisko"), ...przygotuj("Adam Marek", "imie-nazwisko")];
  sprawdz.equal(przygotuj("Marek Adam", "auto", crm)[0].orientacja, "AMBIGUOUS");
  sprawdz.equal(przygotuj("Anna Maria Nowak", "auto")[0].orientacja, "AMBIGUOUS");
});

testuj("Swap rekordu i całej listy dwa razy przywraca pełny stan, także niepewny", () => {
  const osoby = przygotuj("Marek Adam\nKowalski Jan\nJan Kowalski\nAnna Nowak");
  const poczatkowe = structuredClone(osoby);
  silnik.zamienImieNazwisko(osoby[0]);
  sprawdz.equal(osoby[0].orientacja, "LAST_FIRST");
  silnik.ocenImport(osoby, []);
  silnik.zamienImieNazwisko(osoby[0]);
  sprawdz.deepEqual(osoby, poczatkowe);
  osoby.forEach(silnik.zamienImieNazwisko);
  sprawdz.equal(silnik.ocenImport(osoby, []).filter(wynik => wynik.stan === "duplikat").length, 1);
  osoby.forEach(silnik.zamienImieNazwisko);
  sprawdz.deepEqual(osoby, poczatkowe);
});

testuj("Dodaj tylko brakujących: odwrócone wejście daje dokładnie Piotra", () => {
  const crm = przygotuj("Jan Kowalski\nAnna Nowak", "imie-nazwisko");
  const osoby = przygotuj("Kowalski Jan\nNowak Anna\nZieliński Piotr", "auto", crm);
  const gotowe = silnik.ocenImport(osoby, crm).filter(wynik => wynik.stan === "gotowy");
  sprawdz.equal(gotowe.length, 1);
  sprawdz.deepEqual([gotowe[0].osoba.firstName, gotowe[0].osoba.lastName], ["Piotr", "Zieliński"]);
});

for (const [tekst, tryb, imie, nazwisko] of [
  ["Balon Anna,", "nazwisko-imie", "Anna", "Balon"],
  ["Balon Anna;", "nazwisko-imie", "Anna", "Balon"],
  ["Balon, Anna", "nazwisko-imie", "Anna", "Balon"],
  ["Kamińska- Kołacz Izabela,", "nazwisko-imie", "Izabela", "Kamińska-Kołacz"],
  ["Kamińska -Kołacz Izabela", "nazwisko-imie", "Izabela", "Kamińska-Kołacz"],
  ["Kamińska - Kołacz Izabela;", "nazwisko-imie", "Izabela", "Kamińska-Kołacz"],
  ["Anna Maria Czartoryska", "imie-nazwisko", "Anna Maria", "Czartoryska"],
  ["Czartoryska Anna Maria", "nazwisko-imie", "Anna Maria", "Czartoryska"],
  ["Anna Maria Kamińska-Kołacz", "imie-nazwisko", "Anna Maria", "Kamińska-Kołacz"],
  ["Kamińska-Kołacz Anna Maria", "nazwisko-imie", "Anna Maria", "Kamińska-Kołacz"],
  ["Anna Maria Kamińska- Kołacz,", "imie-nazwisko", "Anna Maria", "Kamińska-Kołacz"],
  ["Kamińska - Kołacz Anna Maria;", "nazwisko-imie", "Anna Maria", "Kamińska-Kołacz"]
]) testuj(`Normalizacja i pola CRM: ${tekst}`, () => {
  const wynik = silnik.parsujListe(tekst);
  sprawdz.deepEqual(wynik.bledy, []);
  const osoby = silnik.rozwiazListe(wynik.osoby, tryb);
  sprawdz.equal(osoby.length, 1);
  sprawdz.deepEqual([osoby[0].firstName, osoby[0].lastName], [imie, nazwisko]);
  sprawdz.equal(osoby[0].wejscie, tekst);
  sprawdz.equal(silnik.ocenImport(osoby, [])[0].stan, "gotowy");
});

testuj("Sześć rzeczywistych rekordów: LAST_FIRST i AUTO po normalizacji", () => {
  const tekst = "Adamczyk Katarzyna\nWójcicki Arkadiusz\nMaślany Sylwia\nBalon Anna,\nKamińska- Kołacz Izabela,\nSarnik Piotr";
  sprawdz.deepEqual(silnik.parsujListe(tekst).bledy, []);
  for (const tryb of ["nazwisko-imie", "auto"]) {
    const osoby = przygotuj(tekst, tryb);
    sprawdz.deepEqual(osoby.map(osoba => [osoba.firstName, osoba.lastName]), [
      ["Katarzyna", "Adamczyk"], ["Arkadiusz", "Wójcicki"], ["Sylwia", "Maślany"],
      ["Anna", "Balon"], ["Izabela", "Kamińska-Kołacz"], ["Piotr", "Sarnik"]]);
    sprawdz.ok(silnik.ocenImport(osoby, []).every(wynik => wynik.stan === "gotowy"));
  }
});

testuj("Średniki rozdzielają osoby, a końcowe separatory nie tworzą pustych rekordów", () => {
  for (const tekst of ["Adamczyk Katarzyna; Wójcicki Arkadiusz; Maślany Sylwia; Sarnik Piotr;;;", "Adamczyk Katarzyna;,; Wójcicki Arkadiusz; Maślany Sylwia; Sarnik Piotr;", "Adamczyk Katarzyna;\nWójcicki Arkadiusz;\nMaślany Sylwia;\nSarnik Piotr;"]) {
    const wynik = silnik.parsujListe(tekst);
    sprawdz.deepEqual(wynik.bledy, []);
    sprawdz.equal(wynik.osoby.length, 4);
    sprawdz.deepEqual(silnik.rozwiazListe(wynik.osoby, "nazwisko-imie").map(osoba => osoba.firstName), ["Katarzyna", "Arkadiusz", "Sylwia", "Piotr"]);
  }
  sprawdz.equal(silnik.parsujListe(";;,\nPiotr Sarnik;;;\n,,;").osoby.length, 1);
});

testuj("Średniki nadal obsługują kolumny nazwy i e-mail", () => {
  for (const tekst of ["Jan;Kowalski;jan@x.pl", "Jan Kowalski;jan@x.pl"]) {
    const osoba = przygotuj(tekst, "imie-nazwisko")[0];
    sprawdz.deepEqual([osoba.firstName, osoba.lastName, osoba.email], ["Jan", "Kowalski", "jan@x.pl"]);
  }
});

testuj("Unicode, NBSP i dowolne odstępy przy łączniku są normalizowane tylko w nazwie", () => {
  for (const lacznik of ["-", "‐", "–", "‑"]) {
    for (const odstęp of [" ", "     ", "\u00a0", "\t"]) {
      const osoba = przygotuj(`Kamińska${odstęp}${lacznik}${odstęp}Kołacz Izabela,`, "nazwisko-imie")[0];
      sprawdz.equal(osoba.lastName, "Kamińska-Kołacz");
    }
  }
  sprawdz.equal(przygotuj("Kamińska- Kołacz\tIzabela\tizabela@host–test.pl", "nazwisko-imie")[0].email, "izabela@host–test.pl");
});

testuj("Duplikaty i porównanie korzystają z tej samej normalizacji łącznika", () => {
  const osoby = przygotuj("Kamińska- Kołacz Izabela,\nIzabela Kamińska-Kołacz\nKamińska - Kołacz Izabela;");
  sprawdz.equal(new Set(osoby.map(osoba => osoba.tozsamosc)).size, 1);
  sprawdz.deepEqual(silnik.ocenImport(osoby, []).map(wynik => wynik.stan), ["gotowy", "duplikat", "duplikat"]);
  const crm = silnik.parsujListe("Izabela Kamińska-Kołacz").osoby;
  sprawdz.equal(silnik.porownajUczestnikow(crm, osoby.slice(0, 1)).podsumowanie.zgodne, 1);
  sprawdz.equal(silnik.kluczNazwy("Kamińska - Kołacz Izabela,"), silnik.kluczNazwy("Izabela Kamińska-Kołacz"));
});

testuj("Przecinek wewnętrzny wymaga struktury nazwisko, imię; raw pozostaje oryginalny", () => {
  const osoba = przygotuj("  ,Kamińska- Kołacz, Anna Maria,  ", "nazwisko-imie")[0];
  sprawdz.equal(osoba.wejscie, "  ,Kamińska- Kołacz, Anna Maria,  ");
  sprawdz.equal(osoba.wejscieZnormalizowane, "Kamińska-Kołacz\tAnna Maria");
  sprawdz.deepEqual([osoba.firstName, osoba.lastName], ["Anna Maria", "Kamińska-Kołacz"]);
  sprawdz.equal(silnik.parsujListe("Balon,Anna,Kowalski").bledy.length, 1);
  sprawdz.equal(silnik.normalizujNazwe("a@b.pl,"), "a@b.pl,");
  sprawdz.equal(silnik.parsujListe("Jan Kowalski\ta@b.pl,").bledy.length, 1);
});

testuj("Nadmiarowe odstępy nie przenoszą drugiego imienia do nazwiska", () => {
  for (const tekst of ["Anna  Maria Czartoryska", "Anna Maria   Czartoryska", "Anna\u00a0 Maria Czartoryska"]) {
    const osoba = przygotuj(tekst, "imie-nazwisko")[0];
    sprawdz.deepEqual([osoba.firstName, osoba.lastName], ["Anna Maria", "Czartoryska"]);
  }
});

testuj("AUTO przenosi rozstrzygniętą orientację zestawu również na dwa imiona", () => {
  const osoby = przygotuj("Kowalski Jan\nNowak Anna\nSarnik Piotr\nCzartoryska Anna Maria");
  sprawdz.deepEqual([osoby[3].firstName, osoby[3].lastName, osoby[3].orientacja], ["Anna Maria", "Czartoryska", "LAST_FIRST"]);
  sprawdz.equal(przygotuj("Balon, Anna")[0].orientacja, "LAST_FIRST");
});

testuj("Interpunkcja graniczna nie zmienia AUTO, tożsamości ani oryginalnego wejścia", () => {
  const wzorzec = przygotuj("Balon Anna")[0];
  for (const tekst of ["Balon Anna,,,", "Balon Anna;;;", ",,, Balon Anna,,,", ";;;Balon Anna;;;"]) {
    const wynik = silnik.parsujListe(tekst);
    sprawdz.deepEqual(wynik.bledy, []);
    const osoba = silnik.rozwiazListe(wynik.osoby)[0];
    sprawdz.equal(osoba.wejscie, tekst);
    sprawdz.equal(osoba.tozsamosc, wzorzec.tozsamosc);
    sprawdz.equal(osoba.pewnosc, wzorzec.pewnosc);
    sprawdz.deepEqual([osoba.firstName, osoba.lastName], ["Anna", "Balon"]);
  }
});

testuj("Przecinek rozdziela pełne nazwy, nie rozstrzyga nieznanych kolumn", () => {
  const wynik = silnik.parsujListe("Balon Anna, Wójcicki Arkadiusz");
  sprawdz.equal(wynik.osoby.length, 2);
  sprawdz.equal(wynik.bledy.length, 0);
  sprawdz.equal(przygotuj("Testowy, Nieznany")[0].orientacja, "AMBIGUOUS");
});

testuj("Zapis „Imię Nazwisko - e-mail” rozdziela osobę od adresu, a łącznik w nazwisku zostaje", () => {
  const lista = "Boruń Lucyna - lucyna.borun@arimr.gov.pl\nMarkowska-Komurek Anna - anna.markowska-komurek@arimr.gov.pl\nanna.nowak@example.pl - Anna Nowak\n1. Jan Kowalski – jan@example.pl";
  const wynik = silnik.parsujListe(lista);
  sprawdz.deepEqual(wynik.bledy, []);
  sprawdz.deepEqual(wynik.osoby.map(osoba => [osoba.nazwa, osoba.email]), [
    ["Boruń Lucyna", "lucyna.borun@arimr.gov.pl"],
    ["Markowska-Komurek Anna", "anna.markowska-komurek@arimr.gov.pl"],
    ["Anna Nowak", "anna.nowak@example.pl"],
    ["Jan Kowalski", "jan@example.pl"]]);
  const oceny = silnik.ocenImport(przygotuj(lista), []);
  sprawdz.deepEqual(oceny.map(ocena => ocena.stan), ["gotowy", "gotowy", "gotowy", "gotowy"]);
});
