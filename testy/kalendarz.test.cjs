"use strict";
const testuj = require("node:test");
const sprawdz = require("node:assert/strict");
const { ocenDzien, obliczPozycje } = require("../kalendarz.js");
const { ukladMiesiecy } = require("../kalendarz.js");
const { normalizujKonfiguracje } = require("../kalendarz-ustawienia.js");

testuj("Brak konfiguracji i starszy zapis zachowują formularze oraz domyślne dwa miesiące", () => {
  const domyslna = { tryb: "ulepszony", liczbaMiesiecy: 2, uklad: "poziomy",
    lokalizacje: { wyszukiwarkaSzkolen: true, terminOd: true, terminDo: true } };
  for (const zapis of [undefined, null, {}, { trybPanelu: "boczny" }, { liczbaMiesiecy: 9, uklad: "obcy" }]) sprawdz.deepEqual(normalizujKonfiguracje(zapis), domyslna);
  const zapis = { tryb: "klasyczny", liczbaMiesiecy: 3, uklad: "pionowy", lokalizacje: { terminDo: false } };
  sprawdz.deepEqual(normalizujKonfiguracje(zapis), { ...domyslna, ...zapis, lokalizacje: { ...domyslna.lokalizacje, terminDo: false } });
  sprawdz.deepEqual(zapis.lokalizacje, { terminDo: false });
});
for (const liczbaMiesiecy of [1, 2, 3]) {
  for (const uklad of ["poziomy", "pionowy"]) testuj(`${liczbaMiesiecy} miesiące, układ ${uklad}: format jQuery UI`, () => {
    sprawdz.deepEqual(ukladMiesiecy({ liczbaMiesiecy, uklad }), uklad === "poziomy" ? [1, liczbaMiesiecy] : [liczbaMiesiecy, 1]);
  });
}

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
const maszyna = require("node:vm");
const pliki = require("node:fs");
function uruchomMost() {
  const dokument = new EventTarget();
  const zmiany = [];
  let zakonczOdczyt;
  const pamiec = { local: { get: () => new Promise(zakoncz => { zakonczOdczyt = zakoncz; }) },
    onChanged: { addListener: obsluga => zmiany.push(obsluga) } };
  class ZdarzenieDanych extends Event { constructor(typ, opcje) { super(typ); this.detail = opcje.detail; } }
  const otoczenie = { location: { pathname: "/cmr/wavepanel/szko.php" }, document: dokument, CustomEvent: ZdarzenieDanych, chrome: { storage: pamiec },
    AsystentKalendarz: { normalizujKonfiguracje } };
  maszyna.runInNewContext(pliki.readFileSync(require("node:path").join(__dirname, "../kalendarz-ustawienia.js"), "utf8"), otoczenie);
  return { dokument, otoczenie, zmiany, zakonczOdczyt: zapis => zakonczOdczyt(zapis), ZdarzenieDanych };
}

testuj("Most ISOLATED: nowsza zmiana wygrywa z opóźnionym odczytem, handshake odtwarza konfigurację", async () => {
  const most = uruchomMost();
  const odebrane = [];
  most.dokument.addEventListener("asystent-kalendarz-konfiguracja", zdarzenie => odebrane.push(JSON.parse(zdarzenie.detail)));
  most.zmiany[0]({ asystentKalendarzCRM: { newValue: { tryb: "klasyczny", liczbaMiesiecy: 3, uklad: "pionowy" } } }, "local");
  most.zakonczOdczyt({ asystentKalendarzCRM: { liczbaMiesiecy: 1 } });
  await Promise.resolve();
  sprawdz.equal(odebrane.length, 1);
  sprawdz.equal(odebrane[0].tryb, "klasyczny");
  most.dokument.dispatchEvent(new Event("asystent-kalendarz-gotowy"));
  sprawdz.deepEqual(odebrane[1], odebrane[0]);
  most.zmiany[0]({ asystentKalendarzCRM: { newValue: {} } }, "sync");
  sprawdz.equal(odebrane.length, 2);
});

testuj("Most ISOLATED: diagnostyka przyjmuje tylko dozwolony stan bez wartości pól", () => {
  const most = uruchomMost();
  const stan = { tryb: "ulepszony", liczbaMiesiecy: 2, uklad: "poziomy", widok: "wyszukiwarkaSzkolen",
    instancja: "rozpoznana", adapter: "aktywny", wersja: "1.8.20", wartoscPola: "SEKRET" };
  most.dokument.dispatchEvent(new most.ZdarzenieDanych("asystent-kalendarz-stan", { detail: JSON.stringify(stan) }));
  sprawdz.equal(JSON.stringify(most.otoczenie.AsystentMostKalendarza.stan).includes("SEKRET"), false);
  sprawdz.equal(most.otoczenie.AsystentMostKalendarza.stan.wersja, "1.8.20");
  most.dokument.dispatchEvent(new most.ZdarzenieDanych("asystent-kalendarz-stan", { detail: JSON.stringify({ ...stan, adapter: "SEKRET" }) }));
  sprawdz.equal(most.otoczenie.AsystentMostKalendarza.stan.adapter, "aktywny");
});
