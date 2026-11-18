"use strict";
const { test: testuj } = require("node:test");
const sprawdz = require("node:assert/strict");
const silnik = require("../uczestnicy.js");

testuj("Techniczny uczestnik ma dokładnie 46 podkreślników i jedną spację", () => {
  const osoba = silnik.domyslneUczestnika({}, "pusty-uczestnik");
  sprawdz.equal(osoba.firstName, "_".repeat(46));
  sprawdz.equal(osoba.lastName, " ");
  sprawdz.equal(osoba.lastName.length, 1);
  sprawdz.equal(osoba.zrodlo, "pusty-uczestnik");
  sprawdz.equal(osoba.email, "test@test.pl");
  sprawdz.equal(silnik.domyslneUczestnika({ email: "zastepczy@example.pl" }, "pusty-uczestnik").email, "test@test.pl");
  sprawdz.equal(silnik.rodzajUczestnika(osoba.firstName, osoba.lastName), "pusty-uczestnik");
});
testuj("Rozpoznanie technicznego rekordu nie trimuje nazwiska", () => {
  sprawdz.equal(silnik.rodzajUczestnika("", ""), "pusty-formularz");
  sprawdz.equal(silnik.rodzajUczestnika("Jan", "Kowalski"), "normalny");
  for (const nazwisko of ["", "  ", "Nowak"]) sprawdz.equal(silnik.rodzajUczestnika("_".repeat(46), nazwisko), "normalny");
});
testuj("Wariant techniczny zachowuje wspólne ustawienia domyślne", () => {
  const ustawienia = { telefon: "222222222", rola: "specjalista" };
  sprawdz.equal(silnik.domyslneUczestnika(ustawienia, "pusty-uczestnik").telefon, "222222222");
  sprawdz.equal(silnik.domyslneUczestnika(ustawienia).rola, "specjalista");
  sprawdz.equal(silnik.domyslneUczestnika(ustawienia).firstName, undefined);
});
