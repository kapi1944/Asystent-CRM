"use strict";
const testuj = require("node:test");
const sprawdz = require("node:assert/strict");
const pliki = require("node:fs");
const maszyna = require("node:vm");
const sciezka = require("node:path");
function zdarzenie() {
  const obslugi = [];
  return { addListener: obsluga => obslugi.push(obsluga), emit: (...argumenty) => Promise.all(obslugi.map(obsluga => obsluga(...argumenty))) };
}
function srodowisko(api = true) {
  const wywolania = [];
  const komunikaty = [];
  const kontekst = { dokument: "dokument-1", wersja: "termin-1" };
  let aktywna = 1;
  const chrome = {
    runtime: { id: "test", getURL: plik => "chrome-extension://test/" + plik, onMessage: zdarzenie(), onConnect: zdarzenie(), sendMessage: async wiadomosc => komunikaty.push(wiadomosc) },
    action: { onClicked: zdarzenie() },
    tabs: { query: async () => [{ id: aktywna }], sendMessage: async (karta, wiadomosc) => { wywolania.push({ karta, wiadomosc }); return { stan: { kontekst } }; },
      onActivated: zdarzenie(), onUpdated: zdarzenie(), onRemoved: zdarzenie() }
  };
  if (api) chrome.sidePanel = { open: opcje => { wywolania.push({ otwarcie: opcje }); return Promise.resolve(); } };
  maszyna.runInNewContext(pliki.readFileSync(sciezka.join(__dirname, "../tlo.js"), "utf8"), { chrome, URL, crypto: { randomUUID: () => "sesja-testowa" } });
  const port = { name: "asystent-panel-boczny", sender: { id: "test", url: "chrome-extension://test/sidepanel.html" },
    onMessage: zdarzenie(), onDisconnect: zdarzenie(), postMessage: wiadomosc => komunikaty.push(wiadomosc), disconnect: () => port.onDisconnect.emit() };
  return { chrome, port, wywolania, komunikaty, kontekst, zmienKarte: karta => { aktywna = karta; } };
}
testuj("Panel boczny otwiera się bez wcześniejszego oczekiwania i tylko na żądanie z CRM", async () => {
  const otoczenie = srodowisko();
  let wynik;
  const nadawca = { id: "test", tab: { id: 1, windowId: 3 }, url: "https://crm-semper.pl/cmr/wavepanel/" };
  const zadanie = otoczenie.chrome.runtime.onMessage.emit({ kanal: "asystent-panel", typ: "otworz" }, nadawca, odpowiedz => { wynik = odpowiedz; });
  sprawdz.equal(otoczenie.wywolania[0].otwarcie.windowId, 3);
  await zadanie; sprawdz.equal(wynik.otwarto, true);
  await otoczenie.chrome.runtime.onMessage.emit({ kanal: "asystent-panel", typ: "otworz" }, { ...nadawca, id: "obcy" }, () => {});
  sprawdz.equal(otoczenie.wywolania.length, 1);
});
testuj("Brak sidePanel.open i odrzucenie API nie pozostawiają pozornego sukcesu", async () => {
  for (const odrzucenie of [false, true]) {
    const otoczenie = srodowisko(odrzucenie);
    if (odrzucenie) otoczenie.chrome.sidePanel.open = () => Promise.reject(new Error("Brak gestu"));
    let wynik;
    await otoczenie.chrome.runtime.onMessage.emit({ kanal: "asystent-panel", typ: "otworz" }, { id: "test", tab: { windowId: 1 }, url: "https://crm-semper.pl/cmr/wavepanel/" }, odpowiedz => { wynik = odpowiedz; });
    sprawdz.equal(wynik.otwarto, false);
  }
});
testuj("Ikona wywołuje otwarcie bez await; błąd przywraca pływający", async () => {
  const dostepne = srodowisko();
  const zadanie = dostepne.chrome.action.onClicked.emit({ id: 1, windowId: 2 });
  sprawdz.equal(dostepne.wywolania[0].otwarcie.windowId, 2);
  await zadanie;
  sprawdz.equal(dostepne.komunikaty[0].typ, "wznowWidok");
  const otoczenie = srodowisko(false);
  await otoczenie.chrome.action.onClicked.emit({ id: 1, windowId: 2 });
  sprawdz.equal(otoczenie.wywolania[0].wiadomosc.typ, "plywajacy");
});
testuj("Router odrzuca inną kartę, powtórzony numer i zmianę aktywnej karty", async () => {
  const otoczenie = srodowisko();
  await otoczenie.chrome.runtime.onConnect.emit(otoczenie.port);
  await otoczenie.port.onMessage.emit({ typ: "polacz", okno: 1 });
  const akcja = { typ: "akcja", karta: 1, kontekst: otoczenie.kontekst, klucz: "import", zdarzenie: "click", generacja: 0, numer: 1 };
  await otoczenie.port.onMessage.emit({ ...akcja, karta: 2 });
  sprawdz.equal(otoczenie.wywolania.filter(wpis => wpis.wiadomosc?.typ === "akcja").length, 0);
  await otoczenie.port.onMessage.emit(akcja);
  await otoczenie.port.onMessage.emit(akcja);
  sprawdz.equal(otoczenie.wywolania.filter(wpis => wpis.wiadomosc?.typ === "akcja").length, 1);
  sprawdz.match(otoczenie.komunikaty.at(-1).tekst, /Powtórzone/);
  otoczenie.zmienKarte(2);
  await otoczenie.port.onMessage.emit({ ...akcja, numer: 2 });
  sprawdz.equal(otoczenie.wywolania.filter(wpis => wpis.wiadomosc?.typ === "akcja").length, 1);
  sprawdz.match(otoczenie.komunikaty.at(-1).tekst, /Zmieniono aktywną/);
});
testuj("Powrót bez close pozostawia nieaktywny panel; zamknięcie Port nie pokazuje pływającego", async () => {
  const otoczenie = srodowisko();
  await otoczenie.chrome.runtime.onConnect.emit(otoczenie.port);
  await otoczenie.port.onMessage.emit({ typ: "polacz", okno: 1 });
  await otoczenie.port.onMessage.emit({ typ: "plywajacy", karta: 1, kontekst: otoczenie.kontekst, generacja: 0, numer: 1 });
  sprawdz.equal(otoczenie.wywolania.at(-1).wiadomosc.typ, "plywajacy");
  sprawdz.equal(otoczenie.komunikaty.at(-1).typ, "brak");
  await otoczenie.port.onMessage.emit({ typ: "odswiez" });
  sprawdz.equal(otoczenie.komunikaty.at(-1).typ, "brak");
  const liczba = otoczenie.wywolania.filter(wpis => wpis.wiadomosc?.typ === "plywajacy").length;
  await otoczenie.port.disconnect();
  sprawdz.equal(otoczenie.wywolania.filter(wpis => wpis.wiadomosc?.typ === "plywajacy").length, liczba);
});
testuj("Router nie przyjmuje Port otwartego z karty HTML zamiast natywnego panelu", async () => {
  const otoczenie = srodowisko();
  let rozlaczono = false;
  otoczenie.port.sender.tab = { id: 1 };
  otoczenie.port.disconnect = () => { rozlaczono = true; };
  await otoczenie.chrome.runtime.onConnect.emit(otoczenie.port);
  sprawdz.equal(rozlaczono, true);
});
