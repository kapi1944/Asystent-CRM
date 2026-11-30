"use strict";
const testuj = require("node:test");
const sprawdz = require("node:assert/strict");
require("../uczestnicy.js");
const d = require("../szkolenia-dopasowania.js");
const { odczytajTabeleSzkolen, ocenSzkolenie, przygotujUwagi, domyslnyTypSzkolenia } = require("../szkolenia-zamkniete.js");

const przyklad = ["26.10.2026", "a@example.test", "", "1/2", "Lubuski Urząd Wojewódzki", "Gorzów Wlkp.", "Sala 5",
  "Potok 1400 semper", "Szkolenie z zarządzania", "druk", "30", "", "", "Kontakt", "1 400,00 zł"];
const pola = (zmiany = {}) => ({ ...odczytajTabeleSzkolen(przyklad.join("\t")).rekordy[0].pola, typ: domyslnyTypSzkolenia, ...zmiany });

testuj("Tytuł: jedno dokładne dopasowanie, wiele, podobne, brak, brak źródła", () => {
  const baza = [{ identyfikator: "1", nazwa: "Szkolenie z zarządzania" }, { identyfikator: "2", nazwa: "Szkolenie z zarządzania czasem" }];
  sprawdz.equal(d.dopasujTytul("szkolenie z zarzadzania", baza).status, "jedno");
  sprawdz.equal(d.dopasujTytul("Szkolenie z zarządzania", [...baza, { nazwa: "SZKOLENIE Z ZARZĄDZANIA" }]).status, "wiele");
  const podobne = d.dopasujTytul("Szkolenie z zarządzania czasem pracy", baza);
  sprawdz.equal(podobne.status, "podobne");
  sprawdz.equal(podobne.wybor, null);
  sprawdz.equal(d.dopasujTytul("Coś zupełnie innego", baza).status, "brak");
  sprawdz.equal(d.dopasujTytul("X", undefined).status, "bez-zrodla");
});

testuj("Klienci o identycznej nazwie i różnych NIP wymagają ręcznego wyboru", () => {
  const baza = [{ identyfikator: "1", nazwa: "Lubuski Urząd Wojewódzki", nip: "123-456-32-18", miejscowosc: "Gorzów" },
    { identyfikator: "2", nazwa: "Lubuski Urząd Wojewódzki", nip: "9270000000", miejscowosc: "Zielona Góra" }];
  const wynik = d.dopasujKlienta("Lubuski Urząd Wojewódzki", baza);
  sprawdz.equal(wynik.status, "wiele");
  sprawdz.equal(wynik.kandydaci.length, 2);
  sprawdz.equal(wynik.wybor, null);
  sprawdz.deepEqual(d.opisKlienta(baza[0]), { nazwa: "Lubuski Urząd Wojewódzki", nip: "1234563218", dodatkowe: "Gorzów" });
  sprawdz.equal(d.wybierz(wynik, 1).wybor.identyfikator, "2");
  sprawdz.equal(d.wybierz(wynik, 5).wybor, null);
  const trzeci = { identyfikator: "3", nazwa: "Lubuski Urząd Wojewódzki w Gorzowie" };
  sprawdz.deepEqual(d.dopasujKlienta("Lubuski Urząd Wojewódzki", [...baza, trzeci]).kandydaci, [...baza, trzeci]);
  sprawdz.equal(d.dopasujKlienta("Nieznany", baza).status, "brak"); // brak = bez automatycznego tworzenia klienta
});

testuj("Trener: samo nazwisko, ignorowanie SEMPER/IIST/SD, wielu o tym samym nazwisku", () => {
  sprawdz.equal(d.wyodrebnijNazwisko("Potok 1400 semper"), "Potok");
  for (const z of ["Potok IIST", "Potok sd", "Potok SEMPER", "Potok 1 400,50 Sd"]) sprawdz.equal(d.wyodrebnijNazwisko(z), "Potok");
  sprawdz.equal(ocenSzkolenie(pola()).trener, "Potok");
  const baza = [{ nazwa: "Jan Potok" }, { nazwa: "Anna Potok" }, { nazwa: "Ewa Nowak" }];
  const wynik = d.dopasujTrenera("Potok", baza);
  sprawdz.equal(wynik.status, "wiele");
  sprawdz.equal(wynik.wybor, null);
  sprawdz.equal(d.dopasujTrenera("Nowak", baza).status, "jedno");
  sprawdz.equal(d.dopasujTrenera("Kot", baza).status, "brak");
  sprawdz.equal(d.dopasujTrenera("Potok", [{ nazwa: "Potok Nowak" }]).status, "brak");
  sprawdz.equal(d.dopasujTrenera("Potok", [{ nazwa: "Anna Potok-Kowalska" }]).status, "podobne");
  sprawdz.equal(d.dopasujTrenera("van der Meer", [{ nazwa: "Jan van der Meer" }]).status, "jedno");
});

testuj("Miejscowość: skróty, niejednoznaczność i zachowanie oryginału", () => {
  const r = d.rozpoznajMiasto("Gorzów Wlkp.");
  sprawdz.deepEqual([r.wartosc, r.oryginal, r.status], ["Gorzów Wielkopolski", "Gorzów Wlkp.", "skrot"]);
  sprawdz.equal(d.rozpoznajMiasto("Zielona G.").wartosc, "Zielona Góra");
  sprawdz.equal(d.rozpoznajMiasto("Poznań").status, "bez-zmian");
  sprawdz.equal(d.rozpoznajMiasto("Gorzów").status, "niejednoznaczne");
  sprawdz.ok(ocenSzkolenie(pola({ miasto: "Gorzów" })).bledy.miasto);
  const rekord = odczytajTabeleSzkolen(przyklad.join("\t")).rekordy[0];
  sprawdz.equal(rekord.pola.miasto, "Gorzów Wlkp."); // oryginał zachowany w danych importu
  sprawdz.equal(ocenSzkolenie(pola()).miasto, "Gorzów Wielkopolski");
});

testuj("Kolumna „Gdzie?” i pola niezatwierdzone nie trafiają do oceny ani Uwag", () => {
  const ocena = ocenSzkolenie(pola({ miejsce: "Sala UNIKAT", cena: "99", kontakt: "tajny kontakt", emailAgaty: "x@y.pl" }));
  const uwagi = przygotujUwagi(ocena, "");
  for (const tekst of ["UNIKAT", "99", "tajny", "x@y.pl", "druk"]) sprawdz.ok(!JSON.stringify(ocena).includes(tekst) && !uwagi.includes(tekst), tekst);
  sprawdz.equal(uwagi, "!! UWAGA !! - dodane z tabelki\nUpewnij się czy dane są aktualne!\n\nGrupa 1 z 2\nPlanowana liczba uczestników: 30");
});
