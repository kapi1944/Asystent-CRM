"use strict";
const pliki = require("node:fs");
const sciezka = require("node:path");
const maszyna = require("node:vm");
const sprawdz = require("node:assert/strict");
const { performance: zegar } = require("node:perf_hooks");
const katalog = sciezka.resolve(__dirname, "..");

// Wyłącznie syntetyczne rekordy regresyjne; nie są to dane odczytane z CRM.
const przypadki = [
  ["Jan Kowalski", "Jan", "Kowalski"], ["Kowalski Jan", "Jan", "Kowalski"],
  ["Anna Nowak", "Anna", "Nowak"], ["Nowak Anna", "Anna", "Nowak"],
  ["Dorian Kowalski", "Dorian", "Kowalski"], ["Kowalski Dorian", "Dorian", "Kowalski"],
  ["Olaf Kowalski", "Olaf", "Kowalski"], ["Łukasz Kowalski", "Łukasz", "Kowalski"],
  ["Żaneta Kowalska", "Żaneta", "Kowalska"], ["Andrzej Kowalski", "Andrzej", "Kowalski"],
  ["Zbigniew Kowalski", "Zbigniew", "Kowalski"], ["Krystyna Kowalska", "Krystyna", "Kowalska"],
  ["Anna Maria Czartoryska", "Anna Maria", "Czartoryska"], ["Czartoryska Anna Maria", "Anna Maria", "Czartoryska"],
  ["Anna Maria Kamińska-Kołacz", "Anna Maria", "Kamińska-Kołacz"], ["Kamińska-Kołacz Anna Maria", "Anna Maria", "Kamińska-Kołacz"],
  ["Jan van der Meer", "Jan", "van der Meer"], ["van der Meer Jan", "Jan", "van der Meer"],
  ["Adam Marek", null], ["Marek Adam", null], ["Anna Maria Nowak", null],
  ["Nieznanex Nazwiskox", null], ["Nazwisko\tImię\nKowalski\tDorian", "Dorian", "Kowalski"]
];

function przygotujSilnik(plikDanych) {
  const srodowisko = maszyna.createContext({});
  if (plikDanych) {
    maszyna.runInContext(pliki.readFileSync(plikDanych, "utf8"), srodowisko);
    maszyna.runInContext(pliki.readFileSync(sciezka.join(katalog, "slowniki-pesel.js"), "utf8"), srodowisko);
  } else {
    // Punkt odniesienia: te same reguły parsera i dawny podręczny słownik 22 imion.
    maszyna.runInContext('const imiona = new Set("jan anna piotr adam marek maria katarzyna agnieszka tomasz pawel paweł ewa joanna michal michał janek izabela arkadiusz sylwia".split(" ")); globalThis.AsystentCRMSlownikiPESEL = { pierwsze: nazwa => +imiona.has(nazwa.toLocaleLowerCase("pl-PL")), drugie: () => 0, nazwisko: () => 0 };', srodowisko);
  }
  maszyna.runInContext(pliki.readFileSync(sciezka.join(katalog, "uczestnicy.js"), "utf8"), srodowisko);
  return srodowisko;
}

function zmierz(plikDanych) {
  global.gc?.();
  const pamiecPrzed = process.memoryUsage().heapUsed;
  const poczatek = zegar.now();
  const srodowisko = przygotujSilnik(plikDanych);
  const inicjalizacjaMs = zegar.now() - poczatek;
  const pamiecPoInicjalizacji = process.memoryUsage().heapUsed;
  const silnik = srodowisko.AsystentCRM;
  const lista = Array.from({ length: 500 }, (_, indeks) => przypadki[indeks % 18][0]).join("\n");
  const zimnyPoczatek = zegar.now();
  silnik.rozwiazListe(silnik.parsujListe(lista).osoby);
  const zimnaListaMs = zegar.now() - zimnyPoczatek;
  const czasy = [];
  for (let proba = 0; proba < 10; proba++) {
    const poczatekProby = zegar.now();
    silnik.rozwiazListe(silnik.parsujListe(lista).osoby);
    czasy.push(zegar.now() - poczatekProby);
  }
  let poprawneDecyzje = 0, potwierdzone = 0, blednePotwierdzenia = 0, niejednoznaczne = 0;
  for (const [tekst, imie, nazwisko] of przypadki) {
    const osoba = silnik.rozwiazListe(silnik.parsujListe(tekst).osoby)[0];
    if (!osoba.kolejnoscPotwierdzona) niejednoznaczne++;
    else {
      potwierdzone++;
      if (osoba.firstName !== imie || osoba.lastName !== nazwisko) blednePotwierdzenia++;
    }
    if (imie === null ? !osoba.kolejnoscPotwierdzona : osoba.kolejnoscPotwierdzona && osoba.firstName === imie && osoba.lastName === nazwisko) poprawneDecyzje++;
  }
  global.gc?.();
  return { inicjalizacjaMs, zimnaLista500Ms: zimnaListaMs, cieplaLista500MedianaMs: czasy.sort((a, b) => a - b)[5],
    przyrostPamieciInicjalizacjiBajty: pamiecPoInicjalizacji - pamiecPrzed, przyrostPamieciPoAnalizieBajty: process.memoryUsage().heapUsed - pamiecPrzed,
    przypadki: przypadki.length, poprawneDecyzje, potwierdzone, blednePotwierdzenia, niejednoznaczne,
    trafnoscDecyzji: poprawneDecyzje / przypadki.length, precyzjaPotwierdzen: potwierdzone ? (potwierdzone - blednePotwierdzenia) / potwierdzone : null,
    koszykiWPamieci: srodowisko.AsystentCRMSlownikiPESEL.stanPamieci?.() || null };
}

function porownajDekodowanie(plikDanych) {
  global.gc?.();
  const srodowisko = przygotujSilnik(plikDanych);
  global.gc?.();
  const przed = process.memoryUsage().heapUsed;
  const poczatek = zegar.now();
  for (const prefiks of Object.keys(srodowisko.AsystentCRMDanePESEL.nazwiska)) srodowisko.AsystentCRMSlownikiPESEL.nazwisko(prefiks);
  global.gc?.();
  return { pelneDekodowanieNazwiskMs: zegar.now() - poczatek, dodatkowaPamiecPelnegoIndeksuBajty: process.memoryUsage().heapUsed - przed,
    koszykiNazwisk: srodowisko.AsystentCRMSlownikiPESEL.stanPamieci().nazwiska };
}

if (require.main === module) {
  const wersja = process.argv[2];
  if (wersja && !/^\d{4}-\d{2}-\d{2}-[a-f0-9]{12}$/.test(wersja)) throw new Error("Nieprawidłowa wersja.");
  const folder = wersja ? sciezka.join(katalog, "dane-pesel", wersja) : katalog;
  const poprzednia = process.argv[3];
  if (poprzednia && !/^\d{4}-\d{2}-\d{2}-[a-f0-9]{12}$/.test(poprzednia)) throw new Error("Nieprawidłowa poprzednia wersja.");
  const raport = { data: new Date().toISOString(), srodowisko: process.version + " / " + process.platform, zakres: "Syntetyczna regresja, bez danych CRM; pomiar Node/V8, 500 rekordów.",
    odniesienie: zmierz(poprzednia ? sciezka.join(katalog, "dane-pesel", poprzednia, "slowniki-pesel-dane.js") : null),
    pesel: zmierz(sciezka.join(folder, "slowniki-pesel-dane.js")),
    kosztPominietyPrzezLeniweDekodowanie: porownajDekodowanie(sciezka.join(folder, "slowniki-pesel-dane.js")) };
  console.log(JSON.stringify(raport, null, 2));
  sprawdz.equal(raport.pesel.blednePotwierdzenia, 0, "Błędna automatyczna interpretacja.");
  sprawdz.ok(raport.pesel.poprawneDecyzje >= raport.odniesienie.poprawneDecyzje, "Regresja skuteczności.");
  sprawdz.ok(raport.pesel.cieplaLista500MedianaMs < 1000, "Przekroczony budżet analizy 500 rekordów.");
  if (wersja) pliki.writeFileSync(sciezka.join(folder, "pomiary.json"), JSON.stringify(raport, null, 2) + "\n");
}
module.exports = { przygotujSilnik };
