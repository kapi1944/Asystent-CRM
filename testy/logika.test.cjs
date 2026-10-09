"use strict";
const testuj = require("node:test");
const sprawdz = require("node:assert/strict");
const uczestnicy = require("../uczestnicy.js");
const zgloszenia = require("../zgloszenia.js");
const lista = tekst => uczestnicy.parsujListe(tekst).osoby;
const porownaj = (crm, faktyczna) => uczestnicy.porownajUczestnikow(lista(crm), lista(faktyczna));

testuj("Przykład specyfikacji: zgodne, literówka, brak i nowa osoba", () => {
  const wynik = porownaj("Maciej Kowalski\nBartosz Omielańczyk\nŁukasz Czempas\nPiotr Kowalski", "Kowalski Maciej\nBartosz Omielańczyk\nŁukasz Czempass\nMarek Nowak");
  sprawdz.deepEqual(wynik.podsumowanie, { crm: 4, faktyczna: 4, zgodne: 2, weryfikacja: 1, brak: 1, nowe: 1, weryfikacjaListy: 1 });
});
testuj("Kolejność listy i tokenów, wielkość liter i białe znaki", () => {
  sprawdz.equal(porownaj("Maciej Kowalski\nBartosz Nowak\nPiotr Zieliński", " ZIELIŃSKI   Piotr \nNOWAK\tBartosz\nKowalski Maciej").podsumowanie.zgodne, 3);
});
testuj("Puste wiersze, tabulatory, e-mail i nazwiska wieloczłonowe", () => {
  const wynik = uczestnicy.parsujListe("\nAnna\tMaria\tNowak-Kowalska\tANNA@example.pl\n\nJan;Kowalski\n");
  sprawdz.equal(wynik.bledy.length, 0);
  sprawdz.equal(wynik.osoby.length, 2);
  sprawdz.equal(wynik.osoby[0].email, "anna@example.pl");
  sprawdz.equal(wynik.osoby[0].nazwa, "Anna Maria Nowak-Kowalska");
});
testuj("Błędny rekord wskazuje numer oryginalnego wiersza", () => {
  const wynik = uczestnicy.parsujListe("Jan Kowalski\n\nAnna\nJan Nowak 123\nJan Nowak\tzły@adres");
  sprawdz.deepEqual(wynik.bledy.map(blad => blad.wiersz), [3, 4, 5]);
});
testuj("Duplikaty po obu stronach wymagają weryfikacji", () => {
  const wynik = porownaj("Jan Kowalski\nKowalski Jan", "Jan Kowalski\nJan Kowalski");
  sprawdz.equal(wynik.podsumowanie.zgodne, 0);
  sprawdz.equal(wynik.podsumowanie.weryfikacja, 2);
  sprawdz.equal(wynik.podsumowanie.weryfikacjaListy, 2);
});
testuj("Nadmiarowy duplikat listy nie zostaje automatycznie zaakceptowany", () => {
  const wynik = porownaj("Jan Kowalski", "Jan Kowalski\nJan Kowalski");
  sprawdz.equal(wynik.podsumowanie.weryfikacja, 1);
  sprawdz.equal(wynik.podsumowanie.weryfikacjaListy, 2);
});
testuj("Polskie znaki pozostają znaczące, ich brak wymaga weryfikacji", () => {
  sprawdz.equal(porownaj("Łukasz Czempas", "Lukasz Czempas").podsumowanie.weryfikacja, 1);
  sprawdz.equal(porownaj("Łukasz Czempas", "Łukasz Czempas").podsumowanie.zgodne, 1);
});
testuj("Unicode NFC nie zmienia tożsamości nazwy", () => {
  sprawdz.equal(uczestnicy.kluczNazwy("Piotr Zieliński"), uczestnicy.kluczNazwy("Piotr Zieliński".normalize("NFD")));
});
testuj("Różne imiona i nazwiska nie powodują automatycznej zamiany", () => {
  const wynik = porownaj("Piotr Kowalski", "Marek Nowak");
  sprawdz.equal(wynik.podsumowanie.brak, 1);
  sprawdz.equal(wynik.podsumowanie.nowe, 1);
});
testuj("Podobne nazwiska są zawsze niepewne", () => {
  sprawdz.equal(porownaj("Jan Kowalski", "Jan Kowalska").podsumowanie.zgodne, 0);
  sprawdz.equal(porownaj("Jan Kowalski", "Jan Kowalska").podsumowanie.weryfikacja, 1);
});
testuj("Wielu kandydatów: kolejność nie wybiera zwycięzcy", () => {
  const pierwszy = porownaj("Jan Kowalski\nJan Kowalska", "Jan Kowalsky");
  const drugi = porownaj("Jan Kowalska\nJan Kowalski", "Jan Kowalsky");
  sprawdz.equal(pierwszy.podsumowanie.weryfikacja, 2);
  sprawdz.deepEqual(pierwszy.podsumowanie, drugi.podsumowanie);
  sprawdz.equal(pierwszy.wynikiListy[0].kandydaci.length, 2);
});
testuj("Przetasowanie nazwiska wieloczłonowego z literówką", () => {
  sprawdz.equal(porownaj("Anna Maria Nowak", "Nowakk Anna Maria").podsumowanie.weryfikacja, 1);
});
testuj("Puste listy i jedna osoba", () => {
  sprawdz.equal(porownaj("", "").podsumowanie.crm, 0);
  sprawdz.equal(porownaj("Jan Nowak", "Nowak Jan").podsumowanie.zgodne, 1);
});
testuj("Porównanie nie modyfikuje danych wejściowych", () => {
  const crm = lista("Jan Kowalski");
  const faktyczna = lista("Marek Nowak");
  const oryginalne = JSON.stringify([crm, faktyczna]);
  uczestnicy.porownajUczestnikow(crm, faktyczna);
  sprawdz.equal(JSON.stringify([crm, faktyczna]), oryginalne);
});
testuj("Normalizacja ceny, telefonu, NIP, daty, zgód i kodu", () => {
  const przyklady = [["1 234,50 zł", "cena", "1234.50"], ["+48 (123) 456-789", "telefon", "+48123456789"], ["123-456-78-90", "nip", "1234567890"], ["02.10.2026", "data", "2026-10-02"], ["tAK", "takNie", "Tak"], ["12345", "kod", "12-345"]];
  przyklady.forEach(([wartosc, typ, wynik]) => sprawdz.equal(zgloszenia.normalizujWartosc(wartosc, typ), wynik));
});
testuj("Walidacja odrzuca litery w NIP, złą długość, niemożliwą datę i niejasną cenę", () => {
  [["PL1234567890", "nip"], ["123456789", "nip"], ["31.02.2026", "data"], ["1.234,50", "cena"], ["może", "takNie"]].forEach(([wartosc, typ]) => sprawdz.throws(() => zgloszenia.normalizujWartosc(wartosc, typ)));
});
testuj("Sekcje maila rozdzielają miasto, telefon i e-mail", () => {
  const wynik = zgloszenia.parsujZgloszenie("Dane szkolenia:\nTytuł: Test szkolenia\nMiasto: Poznań\nDane osoby:\nImię i nazwisko: Jan Kowalski\nE-mail: JAN@example.pl\nDane firmy/faktury:\nFirma: Przykład\nMiasto: Warszawa\nNIP: 123-456-78-90\nZgody:\nAkceptacja regulaminu: Tak");
  sprawdz.equal(wynik.bledy.length, 0);
  sprawdz.equal(wynik.dane.miastoSzkolenia, "Poznań");
  sprawdz.equal(wynik.dane.miastoFirmy, "Warszawa");
  sprawdz.equal(wynik.dane.emailOsoby, "jan@example.pl");
});
testuj("Niejednoznaczne oraz sprzeczne dane maila nie trafiają do autofillu", () => {
  const wynik = zgloszenia.parsujZgloszenie("E-mail: jan@example.pl\nNIP: 1234567890\nNIP: 9999999999\nNIP: 1234567890");
  sprawdz.equal(wynik.bledy.length, 2);
  sprawdz.deepEqual(wynik.dane, {});
});
testuj("Limit 500 osób", () => {
  sprawdz.ok(uczestnicy.parsujListe(Array(501).fill("Jan Kowalski").join("\n")).bledy.length);
});
