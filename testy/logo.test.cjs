"use strict";
const testuj = require("node:test");
const sprawdz = require("node:assert/strict");
const pliki = require("node:fs");
const sciezka = require("node:path");
const maszyna = require("node:vm");
const otoczenie = {};
maszyna.runInNewContext(pliki.readFileSync(sciezka.join(__dirname, "../logo-crm.js"), "utf8"), otoczenie);
const { normalizujNazwe, odczytajKonfiguracje } = otoczenie.AsystentLogoCRM;
for (const [wejscie, wynik] of [
  ["KACPER", "KACPER"], ["Tomek", "TOMEK"], ["Paweł", "PAWEŁ"],
  ["ąćęłńóśźż", "ĄĆĘŁŃÓŚŹŻ"], ["  Anna   Maria  ", "ANNA MARIA"],
  ["  [[Paweł]]  ", "PAWEŁ"], ["", "UŻYTKOWNIK"], [" [] ", "UŻYTKOWNIK"],
  [null, "UŻYTKOWNIK"], ["a".repeat(30), "A".repeat(24)],
  ["e\u0328", "Ę"], ["A\n\tB", "A B"]
]) testuj(`Logo: normalizacja ${JSON.stringify(wejscie)}`, () => sprawdz.equal(normalizujNazwe(wejscie), wynik));
testuj("Logo: brak nowego klucza zachowuje nazwę wcześniejszej instalacji", () => {
  sprawdz.equal(odczytajKonfiguracje().wyswietlanaNazwa, "KACPER");
  sprawdz.equal(odczytajKonfiguracje().wlaczone, true);
});
testuj("Logo: wyłączenie zachowuje nazwę, pusta nazwa ma bezpieczny zamiennik", () => {
  sprawdz.equal(odczytajKonfiguracje({ wlaczone: false, wyswietlanaNazwa: "Tomek" }).wyswietlanaNazwa, "TOMEK");
  sprawdz.equal(odczytajKonfiguracje({ wlaczone: false }).wlaczone, false);
  sprawdz.equal(odczytajKonfiguracje({ wyswietlanaNazwa: " " }).wyswietlanaNazwa, "UŻYTKOWNIK");
});
testuj("Logo: HTML pozostaje tekstem, a wejście nie jest mutowane", () => {
  const zapis = { wlaczone: true, wyswietlanaNazwa: "<b>Paweł</b>" };
  sprawdz.equal(odczytajKonfiguracje(zapis).wyswietlanaNazwa, "<B>PAWEŁ</B>");
  sprawdz.equal(zapis.wyswietlanaNazwa, "<b>Paweł</b>");
});
