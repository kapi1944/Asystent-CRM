"use strict";
const testuj = require("node:test");
const sprawdz = require("node:assert/strict");
const { ocenDzien, obliczPozycje } = require("../kalendarz.js");

testuj("Weekend i przeszłość są wybieralne; dzisiaj nie jest przeszłością", () => {
  const dzisiaj = new Date(2026, 9, 6, 23);
  sprawdz.deepEqual(ocenDzien(new Date(2026, 9, 3), dzisiaj), [true, "asystent-weekend asystent-przeszla"]);
  sprawdz.deepEqual(ocenDzien(new Date(2026, 9, 4), dzisiaj), [true, "asystent-weekend asystent-przeszla"]);
  sprawdz.deepEqual(ocenDzien(new Date(2026, 9, 6), dzisiaj), [true, ""]);
  sprawdz.deepEqual(ocenDzien(new Date(2027, 0, 31), dzisiaj), [true, "asystent-weekend"]);
});

testuj("Pozycja pod/nad polem z korektą krawędzi i przewinięciem", () => {
  const ekran = { width: 1000, height: 720 };
  const oknoKalendarza = { width: 400, height: 250 };
  sprawdz.deepEqual(obliczPozycje({ left: 900, top: 40, bottom: 80 }, oknoKalendarza, ekran, { x: 20, y: 300 }),
    { left: 612, top: 388, maxHeight: 632, maxWidth: 984 });
  sprawdz.deepEqual(obliczPozycje({ left: 900, top: 650, bottom: 690 }, oknoKalendarza, ekran),
    { left: 592, top: 392, maxHeight: 642, maxWidth: 984 });
});

testuj("Zbyt mały ekran ogranicza kalendarz do wolnego miejsca bez zasłaniania pola", () => {
  const pozycja = obliczPozycje({ left: 200, top: 100, bottom: 135 }, { width: 400, height: 250 }, { width: 320, height: 200 });
  sprawdz.equal(pozycja.left, 8);
  sprawdz.equal(pozycja.top, 0);
  sprawdz.equal(pozycja.maxHeight, 92);
  sprawdz.equal(pozycja.maxWidth, 304);
});
