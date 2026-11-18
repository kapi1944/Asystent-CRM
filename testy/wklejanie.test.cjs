"use strict";
const { test: testuj } = require("node:test");
const sprawdz = require("node:assert/strict");
const silnik = require("../uczestnicy.js");
const przygotuj = (tekst, tryb = "auto") => {
  const wynik = silnik.parsujListe(tekst);
  return { ...wynik, osoby: silnik.rozwiazListe(wynik.osoby, tryb) };
};

for (const [nazwa, tekst] of [
  ["LP osobno z pustymi wierszami", "LP    NAZWISKO I IMIĘ\n\n1\n\nNowak Anna\n\n2\n\nKowalska Marta\n\n3\n\nWiśniewski Piotr"],
  ["nagłówki i numer z nawiasem osobno", "LP\nNAZWISKO I IMIĘ\n1)\nNowak Anna\n\n2)\nKowalska Marta\n3)\nWiśniewski Piotr"],
  ["numer przy nazwie", "Nazwisko i imię\n1 Nowak Anna\n2. Kowalska Marta\n3) Wiśniewski Piotr"],
  ["CSV ze średnikiem", "LP;Nazwisko;Imię\n1;Nowak;Anna\n2;Kowalska;Marta\n3;Wiśniewski;Piotr"],
  ["CSV z przecinkiem i cudzysłowami", 'LP,Nazwisko,Imię\n1,"Nowak","Anna"\n2,"Kowalska","Marta"\n3,"Wiśniewski","Piotr"'],
  ["TSV", "LP\tNAZWISKO\tIMIĘ\n1\tNowak\tAnna\n2\tKowalska\tMarta\n3\tWiśniewski\tPiotr"],
  ["kolumny spacjami", "LP    NAZWISKO    IMIĘ\n1    Nowak    Anna\n2    Kowalska    Marta\n3    Wiśniewski    Piotr"],
  ["kolumny pionową kreską", "LP | NAZWISKO | IMIĘ\n1 | Nowak | Anna\n2 | Kowalska | Marta\n3 | Wiśniewski | Piotr"]
]) testuj(`Wklejanie: ${nazwa} — dokładnie trzy osoby`, () => {
  const wynik = przygotuj(tekst);
  sprawdz.deepEqual(wynik.bledy, []);
  sprawdz.deepEqual(wynik.osoby.map(osoba => [osoba.firstName, osoba.lastName]), [["Anna", "Nowak"], ["Marta", "Kowalska"], ["Piotr", "Wiśniewski"]]);
  sprawdz.equal(wynik.normalizacja.rekordyZrodlowe, 3);
  sprawdz.equal(wynik.normalizacja.usunieteNumery, 3);
  sprawdz.ok(wynik.osoby.every(osoba => osoba.kolejnoscPotwierdzona));
});

testuj("Białe znaki, wypunktowanie i kolejność źródłowa", () => {
  const wynik = przygotuj("\uFEFFNazwisko i imię\r\n• Żółć\u202fAnna\r\n\r\n- O’Neill\u2007Jan\r\n* Nowak-Kowalska Anna Maria");
  sprawdz.deepEqual(wynik.bledy, []);
  sprawdz.deepEqual(wynik.osoby.map(osoba => [osoba.firstName, osoba.lastName]), [["Anna", "Żółć"], ["Jan", "O’Neill"], ["Anna Maria", "Nowak-Kowalska"]]);
});

testuj("Wieloczłonowe nazwisko i drugie imię zachowują wszystkie znaki", () => {
  for (const [tekst, tryb] of [["Nazwisko i imię\nvan der Meer Jan\nNowak-Kowalska Anna Maria", "auto"],
    ["van der Meer Jan\nNowak-Kowalska Anna Maria", "nazwisko-imie"],
    ["Jan van der Meer\nAnna Maria Nowak-Kowalska", "imie-nazwisko"]]) {
    const wynik = przygotuj(tekst, tryb);
    sprawdz.deepEqual(wynik.osoby.map(osoba => [osoba.firstName, osoba.lastName]), [["Jan", "van der Meer"], ["Anna Maria", "Nowak-Kowalska"]]);
  }
  sprawdz.equal(przygotuj("Nazwisko i imię\nTestowy Drugi Nieznany").osoby[0].kolejnoscPotwierdzona, false);
  sprawdz.equal(przygotuj("Imię\tNazwisko\nNieznany\tvan der Meer").osoby[0].kolejnoscPotwierdzona, true);
});

testuj("Ręczny tryb nadpisuje nagłówek, brak dowodów wymaga sprawdzenia", () => {
  const osoba = przygotuj("Nazwisko\tImię\nNowak\tAnna", "imie-nazwisko").osoby[0];
  sprawdz.deepEqual([osoba.firstName, osoba.lastName], ["Nowak", "Anna"]);
  const ocena = silnik.ocenImport(przygotuj("Testowy Nieznany").osoby, [])[0];
  sprawdz.equal(ocena.stan, "kolejnosc");
  sprawdz.equal(ocena.wynikAnalizy, "WYMAGA SPRAWDZENIA");
});

testuj("Dodatkowe kolumny są oddzielone od nazwy, firma wymaga decyzji", () => {
  const wynik = przygotuj("LP;Nazwisko i imię;Stanowisko;Firma;E-mail;Telefon\n1;Nowak Anna;Doradca;Firma Testowa;anna@example.pl;123456789");
  sprawdz.deepEqual(wynik.bledy, []);
  const osoba = wynik.osoby[0];
  sprawdz.deepEqual([osoba.firstName, osoba.lastName, osoba.rola, osoba.telefon, osoba.email], ["Anna", "Nowak", "Doradca", "123456789", "anna@example.pl"]);
  sprawdz.deepEqual(osoba.dodatkowe, ["Firma Testowa"]);
  sprawdz.equal(silnik.ocenImport([osoba], [])[0].stan, "bledny");
  osoba.dodatkowePotwierdzone = true;
  sprawdz.equal(silnik.ocenImport([osoba], [])[0].stan, "gotowy");
  sprawdz.equal(wynik.normalizacja.bezpieczna, false);
});

testuj("Nieznane kolumny bez nagłówka, puste pola i osierocone LP nie znikają", () => {
  const wynik = przygotuj("Imię\tNazwisko\nAnna\t\nJan\tNowak\tDodatkowa\n123");
  sprawdz.equal(wynik.osoby.length, 0);
  sprawdz.equal(wynik.bledy.length, 3);
  sprawdz.ok(wynik.bledy.every(blad => blad.wejscie));
  const kolumny = przygotuj("Jan\tKowalski\tFirma Testowa", "imie-nazwisko");
  sprawdz.equal(silnik.ocenImport(kolumny.osoby, [])[0].stan, "bledny");
});

testuj("CSV bez nagłówków i błędne cytowanie nie tworzą fikcyjnych osób", () => {
  sprawdz.deepEqual(przygotuj('1,"Nowak","Anna"', "nazwisko-imie").osoby.map(osoba => [osoba.firstName, osoba.lastName]), [["Anna", "Nowak"]]);
  sprawdz.equal(przygotuj('"Nowak","Anna","anna@example.pl"', "nazwisko-imie").osoby[0].email, "anna@example.pl");
  const wynik = przygotuj('Nazwisko,Imię\n"Nowak,Anna\nKowalski,Jan');
  sprawdz.equal(wynik.osoby.length, 0);
  sprawdz.equal(wynik.bledy.length, 1);
  sprawdz.match(wynik.bledy[0].powod, /cudzysłów/);
  sprawdz.equal(przygotuj('Nazwisko,Imię\n"Nowak"x,Anna').bledy.length, 1);
});

testuj("Jawne etykiety pól rozstrzygają dany rekord, bez zmiany kolejnych", () => {
  const wynik = przygotuj("Nazwisko: van der Meer;Imię: Nieznany;E-mail: jan@example.pl\nImię: Anna;Nazwisko: Nowak\nMarek Adam");
  sprawdz.deepEqual(wynik.bledy, []);
  sprawdz.deepEqual(wynik.osoby.slice(0, 2).map(osoba => [osoba.firstName, osoba.lastName]), [["Nieznany", "van der Meer"], ["Anna", "Nowak"]]);
  sprawdz.equal(wynik.osoby[2].kolejnoscPotwierdzona, false);
});

testuj("Błędny e-mail mapowanej kolumny i nietypowy nagłówek zachowują źródło", () => {
  const wynik = przygotuj("Nazwisko;Imię;E-mail\nNowak;Anna;niepoprawny");
  sprawdz.equal(wynik.osoby.length, 0);
  sprawdz.equal(wynik.bledy.length, 1);
  sprawdz.match(wynik.bledy[0].wejscie, /niepoprawny/);
  for (const pole of ["constructor", "__proto__", "toString"]) {
    const osoby = przygotuj(`Nazwisko;Imię;${pole}\nNowak;Anna;Zachowaj`).osoby;
    sprawdz.equal(osoby[0].dodatkowe[0], "Zachowaj");
  }
});

testuj("Wklejenie zachowuje oryginał, granice zaznaczenia i kursor", () => {
  const tekst = "LP\nNAZWISKO I IMIĘ\n1\nNowak Anna\n2\nKowalska Marta";
  const wynik = silnik.przygotujWklejenieListy("", 0, 0, tekst);
  sprawdz.equal(wynik.wartosc, "Nowak Anna\nKowalska Marta");
  sprawdz.equal(wynik.oryginal, tekst);
  sprawdz.equal(wynik.kursor, wynik.wartosc.length);
  sprawdz.equal(wynik.oczyszczona, true);
  const obecna = "Piotr Wiśniewski\nDO ZAMIANY\nAnna Żółć";
  const poczatek = obecna.indexOf("DO ZAMIANY");
  const srodek = silnik.przygotujWklejenieListy(obecna, poczatek, poczatek + "DO ZAMIANY".length, tekst);
  sprawdz.equal(srodek.wartosc, "Piotr Wiśniewski\nNowak Anna\nKowalska Marta\nAnna Żółć");
  sprawdz.equal(srodek.kursor, poczatek + wynik.wartosc.length);
  sprawdz.equal(srodek.wynikCalosci.osoby.length, 4);
  const wewnatrz = silnik.przygotujWklejenieListy("Anna Nowak", 2, 4, "1. Jan Kowalski");
  sprawdz.equal(wewnatrz.oczyszczona, false);
  sprawdz.equal(wewnatrz.wartosc, "An1. Jan Kowalski Nowak");
});

testuj("Niejednoznaczne i puste dane zachowują istniejący tekst", () => {
  const wynik = silnik.przygotujWklejenieListy("Jan Nowak\n", 10, 10, "Testowy Nieznany\n\n123");
  sprawdz.equal(wynik.oczyszczona, false);
  sprawdz.equal(wynik.wartosc, "Jan Nowak\nTestowy Nieznany\n\n123");
  sprawdz.equal(silnik.przygotujWklejenieListy("Anna", 4, 4, "").wartosc, "Anna");
});

testuj("Identyczne osoby pozostają do decyzji, ręczne pominięcie jest respektowane", () => {
  const osoby = przygotuj("Jan Nowak\nJan Nowak").osoby;
  sprawdz.deepEqual(silnik.ocenImport(osoby, []).map(ocena => ocena.stan), ["gotowy", "duplikat"]);
  osoby[1].decyzja = "pomin";
  sprawdz.equal(silnik.ocenImport(osoby, [])[1].stan, "pomin");
  osoby[1].decyzja = "nowa"; osoby[1].powtorzeniePotwierdzone = true;
  sprawdz.equal(silnik.ocenImport(osoby, [osoby[0]])[1].stan, "gotowy");
});

for (const liczba of [1, 8, 20, 50, 100, 500]) testuj(`Licznik źródłowy i limit: ${liczba} osób`, () => {
  const tekst = "LP;Nazwisko;Imię\n" + Array.from({ length: liczba }, (_, indeks) => `${indeks + 1};Testowy;Jan`).join("\n");
  const wynik = przygotuj(tekst);
  sprawdz.equal(wynik.osoby.length, liczba);
  sprawdz.equal(wynik.normalizacja.rekordyZrodlowe, liczba);
  sprawdz.equal(wynik.bledy.length, 0);
  const oceny = silnik.ocenImport(wynik.osoby, []);
  sprawdz.equal(silnik.podsumujOcenyImportu(oceny).wszystkie, liczba);
});

testuj("Limit uwzględnia również nieodczytane rekordy", () => {
  sprawdz.ok(przygotuj(Array(501).fill("Niekompletny").join("\n")).bledy.some(blad => blad.wiersz === 0));
});

for (const separator of [", ", "; ", ",; ", ";\n"]) testuj(`Lista osób: separator ${JSON.stringify(separator)}`, () => {
  const nazwy = ["Jakub Szczepański", "Sławomir Żakowski", "Anna Kubik"];
  const tekst = nazwy.join(separator);
  const wynik = przygotuj(tekst);
  sprawdz.deepEqual(wynik.bledy, []);
  sprawdz.deepEqual(wynik.osoby.map(osoba => [osoba.firstName, osoba.lastName]), [["Jakub", "Szczepański"], ["Sławomir", "Żakowski"], ["Anna", "Kubik"]]);
  sprawdz.equal(silnik.podsumujOcenyImportu(silnik.ocenImport(wynik.osoby, [])).wszystkie, 3);
  sprawdz.equal(wynik.normalizacja.tekstZrodlowy, tekst);
  sprawdz.ok(wynik.osoby.every(osoba => tekst.includes(osoba.wejscie) && osoba.wejscieZrodlowe));
});

testuj("Mieszane separatory, puste fragmenty i wieloczłonowe nazwy", () => {
  const wynik = przygotuj(",; Anna Maria Kowalska-Nowak,,; Piotr Zieliński; Anna Żółć, Jan Kowalski;;", "imie-nazwisko");
  sprawdz.deepEqual(wynik.bledy, []);
  sprawdz.deepEqual(wynik.osoby.map(osoba => [osoba.firstName, osoba.lastName]),
    [["Anna Maria", "Kowalska-Nowak"], ["Piotr", "Zieliński"], ["Anna", "Żółć"], ["Jan", "Kowalski"]]);
});

testuj("Przecinek wewnątrz osoby oraz kolumny e-mail pozostają obsługiwane", () => {
  for (const tekst of ["Kowalski, Jan", "Jan;Kowalski;jan@example.pl", '"Jan","Kowalski","jan@example.pl"', "Jan\tKowalski\tjan@example.pl"]) {
    const wynik = przygotuj(tekst);
    sprawdz.deepEqual(wynik.bledy, []);
    sprawdz.equal(wynik.osoby.length, 1);
    sprawdz.deepEqual([wynik.osoby[0].firstName, wynik.osoby[0].lastName], ["Jan", "Kowalski"]);
  }
  sprawdz.equal(przygotuj("Kowalski, Jan; Nowak, Anna").osoby.length, 2);
});

testuj("Adresy e-mail są przypisane wyłącznie do własnych fragmentów", () => {
  const wynik = przygotuj("Jan Kowalski jan@example.pl, Anna Nowak anna@example.pl; Piotr Zieliński piotr@example.pl");
  sprawdz.deepEqual(wynik.bledy, []);
  sprawdz.deepEqual(wynik.osoby.map(osoba => [osoba.firstName, osoba.email]), [["Jan", "jan@example.pl"], ["Anna", "anna@example.pl"], ["Piotr", "piotr@example.pl"]]);
});

testuj("Niejednoznaczne granice nie łączą osób i nie przypisują cudzego e-maila", () => {
  for (const tekst of ["Jan Kowalski; Nieznany", "Jan Kowalski; Anna", "Jan Kowalski, Nieznany", "Jan Kowalski;anna@example.pl;Anna Nowak", "Jan Kowalski, Jan; Anna Nowak"]) {
    const wynik = przygotuj(tekst);
    sprawdz.equal(wynik.osoby.length, 0, tekst);
    sprawdz.equal(wynik.bledy.length, 1, tekst);
    sprawdz.equal(wynik.bledy[0].wejscie, tekst);
    sprawdz.equal(wynik.normalizacja.bezpieczna, false);
  }
  const osoby = przygotuj("Testowy Nieznany, Marek Adam").osoby;
  sprawdz.ok(silnik.ocenImport(osoby, []).every(ocena => ocena.stan !== "gotowy"));
});

testuj("Lista stu osób, duplikaty i limit zachowują dotychczasowe zasady", () => {
  const wynik = przygotuj(Array(100).fill("Jan Kowalski").join(", "));
  sprawdz.equal(wynik.osoby.length, 100);
  const oceny = silnik.ocenImport(wynik.osoby, []);
  sprawdz.equal(oceny.filter(ocena => ocena.stan === "duplikat").length, 99);
  sprawdz.equal(silnik.podsumujOcenyImportu(oceny).wszystkie, 100);
  sprawdz.ok(przygotuj(Array(501).fill("Jan Kowalski").join("; ")).bledy.some(blad => blad.wiersz === 0));
});

testuj("Wklejenie listy i ponowny odczyt TSV zachowują pola i źródło", () => {
  const tekst = "Jan Kowalski jan@example.pl, Anna Żółć anna@example.pl";
  const wklejenie = silnik.przygotujWklejenieListy("", 0, 0, tekst);
  sprawdz.equal(wklejenie.oryginal, tekst);
  const pola = osoby => osoby.map(osoba => [osoba.firstName, osoba.lastName, osoba.email]);
  const osoby = przygotuj(tekst).osoby;
  sprawdz.deepEqual(pola(przygotuj(wklejenie.wartosc).osoby), pola(osoby));
  const arkusz = "Imię\tNazwisko\tE-mail\n" + pola(osoby).map(wiersz => wiersz.join("\t")).join("\n");
  sprawdz.deepEqual(pola(przygotuj(arkusz).osoby), pola(osoby));
});
