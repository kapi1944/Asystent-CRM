"use strict";
const testuj = require("node:test");
const sprawdz = require("node:assert/strict");
const pliki = require("node:fs");
const sciezka = require("node:path");
const maszyna = require("node:vm");
const kod = pliki.readFileSync(sciezka.join(__dirname, "../motyw-crm.js"), "utf8");
function utworzElement() {
  const atrybuty = new Map();
  const zdarzenia = new Map();
  return { hidden: true, atrybuty, zdarzenia, setAttribute: (nazwa, wartosc) => atrybuty.set(nazwa, wartosc),
    removeAttribute: nazwa => atrybuty.delete(nazwa), addEventListener: (nazwa, funkcja) => zdarzenia.set(nazwa, funkcja) };
}
function otoczenieTestu({ zapis, odczyt, bladZapisu = false } = {}) {
  let zmianaPamieci;
  let zmianaSystemu;
  let pamiec = zapis;
  const zapisy = [];
  const system = { matches: false, addEventListener: (_, funkcja) => { zmianaSystemu = funkcja; } };
  const otoczenie = { document: { documentElement: utworzElement() }, location: { protocol: "chrome-extension:" },
    matchMedia: () => system, chrome: { storage: { local: {
      get: () => odczyt || Promise.resolve({ asystentMotywCRM: pamiec }),
      set: async dane => { if (bladZapisu) throw new Error("Brak pamięci"); pamiec = dane.asystentMotywCRM; zapisy.push(dane); }
    }, onChanged: { addListener: funkcja => { zmianaPamieci = funkcja; } } } } };
  maszyna.runInNewContext(kod, otoczenie);
  return { modul: otoczenie.AsystentMotywCRM, zapisy, system,
    zmienPamiec: wartosc => { pamiec = wartosc; zmianaPamieci({ asystentMotywCRM: { newValue: wartosc } }, "local"); },
    zmienSystem: wartosc => { system.matches = wartosc; zmianaSystemu(); } };
}
const zaczekaj = () => new Promise(rozwiaz => setImmediate(rozwiaz));
testuj("Motyw: brak ustawień zachowuje oryginał i nie inicjalizuje pamięci", async () => {
  const proba = otoczenieTestu(); const gospodarz = utworzElement(); const przycisk = utworzElement();
  proba.modul.podlaczPanel(gospodarz, przycisk); await zaczekaj();
  sprawdz.equal(gospodarz.atrybuty.size, 0); sprawdz.equal(przycisk.textContent, "☀️"); sprawdz.equal(przycisk.hidden, false);
  sprawdz.equal(proba.zapisy.length, 0);
});
testuj("Motyw: niepoprawne dane mają bezpieczne wartości domyślne", () => {
  const proba = otoczenieTestu();
  sprawdz.equal(JSON.stringify(proba.modul.normalizujKonfiguracje({ crm: "<script>", panel: true })), '{"crm":"oryginalny","panel":"dopasuj"}');
});
testuj("Motyw: nowsza zmiana pamięci wygrywa z opóźnionym odczytem", async () => {
  let zakonczOdczyt;
  const proba = otoczenieTestu({ odczyt: new Promise(rozwiaz => { zakonczOdczyt = rozwiaz; }) });
  const gospodarz = utworzElement(); proba.modul.podlaczPanel(gospodarz);
  proba.zmienPamiec({ crm: "dark-emerald", panel: "dopasuj" });
  zakonczOdczyt({ asystentMotywCRM: { crm: "oryginalny" } }); await zaczekaj();
  sprawdz.equal(gospodarz.atrybuty.get("data-asystent-panel-motyw"), "dark-emerald");
});
testuj("Motyw: automatyczny śledzi system bez zapisu ustawień", async () => {
  const proba = otoczenieTestu({ zapis: { crm: "automatyczny" } });
  const gospodarz = utworzElement(); proba.modul.podlaczPanel(gospodarz); await zaczekaj();
  proba.zmienSystem(true); sprawdz.equal(gospodarz.atrybuty.get("data-asystent-panel-motyw"), "dark-emerald");
  proba.zmienSystem(false); sprawdz.equal(gospodarz.atrybuty.size, 0); sprawdz.equal(proba.zapisy.length, 0);
});
testuj("Motyw: niezależny jasny panel pozostaje jasny przy ciemnym CRM", async () => {
  const proba = otoczenieTestu({ zapis: { crm: "dark-emerald", panel: "jasny" } });
  const gospodarz = utworzElement(); const przycisk = utworzElement(); proba.modul.podlaczPanel(gospodarz, przycisk); await zaczekaj();
  sprawdz.equal(gospodarz.atrybuty.size, 0); sprawdz.equal(przycisk.textContent, "🌙");
});
testuj("Motyw: szybki wybór zastępuje auto i zachowuje niezależny wybór panelu", async () => {
  const proba = otoczenieTestu({ zapis: { crm: "automatyczny", panel: "jasny" } });
  const gospodarz = utworzElement(); const przycisk = utworzElement(); proba.modul.podlaczPanel(gospodarz, przycisk); await zaczekaj();
  await przycisk.zdarzenia.get("click")({ stopPropagation() {} });
  sprawdz.equal(JSON.stringify(proba.zapisy[0]), '{"asystentMotywCRM":{"crm":"dark-emerald","panel":"jasny"}}');
});
testuj("Motyw: błąd zapisu nie zmienia motywu i udostępnia ponowienie", async () => {
  const proba = otoczenieTestu({ bladZapisu: true }); const gospodarz = utworzElement(); const przycisk = utworzElement();
  proba.modul.podlaczPanel(gospodarz, przycisk); await zaczekaj();
  await przycisk.zdarzenia.get("click")({ stopPropagation() {} });
  sprawdz.equal(przycisk.textContent, "☀️"); sprawdz.equal(przycisk.disabled, false); sprawdz.match(przycisk.title, /Nie udało się/);
});
testuj("Motyw: usunięcie konfiguracji przywraca jasny panel", async () => {
  const proba = otoczenieTestu({ zapis: { crm: "dark-emerald" } }); const gospodarz = utworzElement();
  proba.modul.podlaczPanel(gospodarz); await zaczekaj(); proba.zmienPamiec(undefined);
  sprawdz.equal(gospodarz.atrybuty.size, 0);
});
