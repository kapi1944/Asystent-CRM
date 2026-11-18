"use strict";
const testuj = require("node:test");
const sprawdz = require("node:assert/strict");
const pliki = require("node:fs");
const sciezka = require("node:path");
const maszyna = require("node:vm");
function zdarzenie() {
  const obslugi = [];
  return { addListener: obsluga => obslugi.push(obsluga), emit: (...argumenty) => Promise.all(obslugi.map(obsluga => obsluga(...argumenty))) };
}
function srodowisko(poczatkowy = {}, boczny = true) {
  let zapis = structuredClone(poczatkowy);
  const otwarcia = [];
  const chrome = {
    storage: { local: { get: async () => zapis, set: async dane => { zapis = structuredClone(dane); } } },
    runtime: { id: "test", getURL: plik => "chrome-extension://test/" + plik, onInstalled: zdarzenie(), onMessage: zdarzenie(), onConnect: zdarzenie() },
    tabs: { create: async dane => otwarcia.push(dane), onActivated: zdarzenie(), onUpdated: zdarzenie(), onRemoved: zdarzenie() }
  };
  if (boczny) chrome.sidePanel = { open: () => Promise.resolve() };
  maszyna.runInNewContext(pliki.readFileSync(sciezka.join(__dirname, "../tlo.js"), "utf8"), { chrome, URL });
  return { chrome, otwarcia, zapis: () => zapis };
}
testuj("F5: czysta instalacja preferuje obsługiwany panel boczny, bez niego pływający", async () => {
  for (const boczny of [true, false]) {
    const otoczenie = srodowisko({}, boczny);
    await otoczenie.chrome.runtime.onInstalled.emit({ reason: "install" });
    sprawdz.equal(otoczenie.zapis().asystentUstawienia.trybPanelu, boczny ? "boczny" : "plywajacy");
    sprawdz.equal(otoczenie.zapis().asystentUstawienia.domyslneSzablonySemper, false);
    sprawdz.equal(otoczenie.zapis().asystentUstawienia.trybInterfejsu, "standardowy");
    sprawdz.equal(otoczenie.zapis().asystentLogoCRM.wyswietlanaNazwa, "UŻYTKOWNIK");
    sprawdz.equal(otoczenie.zapis().asystentLogoCRM.wlaczone, true);
    sprawdz.equal(otoczenie.otwarcia.length, 1);
  }
});
testuj("F5: aktualizacja i każdy istniejący zapis wykluczają inicjalizację ustawień", async () => {
  for (const poczatkowy of [{}, { asystentHistoria: [] }, { asystentUstawienia: { trybPanelu: "plywajacy", rozmiarPanelu: { szerokosc: 620, wysokosc: 700 }, domyslneSzablonySemper: true } }]) {
    for (const powod of ["install", "update", "chrome_update"]) {
      if (powod === "install" && !Object.keys(poczatkowy).length) continue;
      const otoczenie = srodowisko(poczatkowy);
      await otoczenie.chrome.runtime.onInstalled.emit({ reason: powod });
      sprawdz.deepEqual(otoczenie.zapis(), poczatkowy);
      sprawdz.equal(otoczenie.otwarcia.length, 0);
    }
  }
});
testuj("F5: obca strona i treść CRM nie mogą żądać raportu przez kanał konfiguracji", async () => {
  const otoczenie = srodowisko();
  for (const nadawca of [{ id: "obcy", url: "chrome-extension://test/ustawienia.html" }, { id: "test", url: "https://crm-semper.pl/cmr/wavepanel/" }]) {
    let odpowiedziano = false;
    await otoczenie.chrome.runtime.onMessage.emit({ kanal: "asystent-konfiguracja", typ: "sprawdz" }, nadawca, () => { odpowiedziano = true; });
    sprawdz.equal(odpowiedziano, false);
  }
});
