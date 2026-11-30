"use strict";
const sprawdz = require("node:assert/strict");
const pliki = require("node:fs");
const sciezka = require("node:path");
const { chromium } = require(process.env.ASYSTENT_PLAYWRIGHT || "playwright");
const katalog = process.env.ASYSTENT_TEST_KATALOG || sciezka.resolve(__dirname, "..");

(async () => {
  const przegladarka = await chromium.launch({
    executablePath: process.env.ASYSTENT_CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe",
    args: ["--disable-background-networking", "--disable-component-update", "--host-resolver-rules=MAP * ~NOTFOUND"]
  });
  try {
    const strona = await przegladarka.newPage();
    await strona.route("http://asystent.test/**", trasa => {
      const nazwa = sciezka.basename(new URL(trasa.request().url()).pathname);
      const typ = { ".js": "text/javascript", ".html": "text/html", ".css": "text/css" }[sciezka.extname(nazwa)];
      return typ ? trasa.fulfill({ contentType: typ + "; charset=utf-8", body: pliki.readFileSync(sciezka.join(katalog, nazwa)) }) : trasa.abort();
    });
    await strona.route(/^(?!http:\/\/asystent\.test)/, trasa => trasa.abort());
    await strona.addInitScript(() => {
      const polecenia = [], zmiany = [], porty = [];
      let kontroler = { a: false, b: false, c: false }, karta = 1, generacja = 0, otwarte = true;
      const oczekujace = [];
      const zdarzenie = () => {
        const obslugi = [];
        return { addListener: obsluga => obslugi.push(obsluga), wyslij: dane => obslugi.forEach(obsluga => obsluga(dane)) };
      };
      const opis = (klucz, znacznik, dzieci, atrybuty = {}, otwarty) => ({ klucz, znacznik, dzieci, atrybuty, otwarty });
      const sekcja = (klucz, dzieci = []) => opis(klucz, "details", [
        opis(klucz + "-summary", "summary", [{ tekst: klucz }], { id: klucz + "-summary" }), ...dzieci
      ], { id: klucz }, kontroler[klucz]);
      function stan(zrodlo, zakonczono, zadanie) {
        return { typ: "stan", karta, generacja, zrodlo, zakonczono, zadanie, kontekst: { dokument: "dok-" + karta, wersja: "formularz" },
          styl: ":host {display:block}", widok: opis("panel", "section", [
            sekcja("a", [sekcja("c"), opis("pole", "input", [], { id: "pole" }),
              opis("przycisk", "button", [{ tekst: "Przycisk" }], { id: "przycisk" })]), sekcja("b")
          ], { id: "panel" }) };
      }
      function wykonaj(wpis) {
        const { polecenie, port, migawka } = wpis;
        if (polecenie.typ === "odswiez") port.onMessage.wyslij(migawka);
        else if (polecenie.typ === "plywajacy") port.onMessage.wyslij({ typ: "brak", generacja: ++generacja, kod: "PANEL_FLOATING_ACTIVE" });
        else {
          if (typeof polecenie.otwarty === "boolean") kontroler[polecenie.klucz] = polecenie.otwarty;
          port.onMessage.wyslij(stan("polecenie", polecenie.numer));
        }
      }
      globalThis.proba = {
        polecenia, zmiany, oczekujace, porty, stan,
        wstrzymaj: () => { otwarte = false; },
        wypusc: () => wykonaj(oczekujace.shift()),
        wznow: () => { otwarte = true; oczekujace.splice(0).forEach(wykonaj); },
        zmienKarte: numer => {
          karta = numer; generacja++; kontroler = { a: false, b: false, c: false };
          porty.at(-1).onMessage.wyslij({ typ: "brak", generacja, kod: "CONNECTION_PENDING" });
          porty.at(-1).onMessage.wyslij(stan("kontekst"));
        },
        obserwuj: () => document.getElementById("widok").shadowRoot.addEventListener("toggle", zdarzenie =>
          zmiany.push([zdarzenie.target.id, zdarzenie.target.open, zdarzenie.isTrusted]), true)
      };
      globalThis.chrome = {
        storage: { local: { get: async () => ({}), set: async () => {} } },
        windows: { getCurrent: async () => ({ id: 1 }) },
        runtime: { getManifest: () => ({ version: "1.1.0" }), onMessage: zdarzenie(), connect: () => {
          const port = { onMessage: zdarzenie(), onDisconnect: zdarzenie() };
          port.disconnect = () => port.onDisconnect.wyslij();
          port.postMessage = polecenie => {
            polecenia.push(polecenie);
            if (polecenie.typ === "polacz") port.onMessage.wyslij(stan("polacz", undefined, polecenie.zadanie));
            else {
              const wpis = { polecenie, port, migawka: stan("odswiez", undefined, polecenie.zadanie) };
              if (otwarte) wykonaj(wpis);
              else oczekujace.push(wpis);
            }
          };
          porty.push(port);
          return port;
        } }
      };
    });
    await strona.goto("http://asystent.test/sidepanel.html");
    const sekcja = strona.locator("#a");
    await sekcja.waitFor();
    const stanSekcji = (id = "a") => strona.locator("#" + id).evaluate(wezel => wezel.open);
    const akcje = () => strona.evaluate(() => proba.polecenia.filter(p => ["toggle", "ustawStanSekcji"].includes(p.zdarzenie)));
    const poczekajNa = typ => strona.waitForFunction(typ => proba.oczekujace[0]?.polecenie.typ === typ, typ);
    const wypusc = () => strona.evaluate(() => proba.wypusc());
    await strona.evaluate(() => { proba.obserwuj(); proba.wstrzymaj(); });
    await poczekajNa("odswiez");
    sprawdz.equal(await stanSekcji(), false);
    await strona.locator("#a-summary").click();
    await strona.waitForFunction(() => proba.zmiany.some(([id, stan]) => id === "a" && stan));
    await wypusc();
    await poczekajNa("akcja");
    if (process.argv.includes("--przed")) {
      await strona.waitForFunction(() => proba.zmiany.some(([id, stan]) => id === "a" && !stan));
      for (let indeks = 0; indeks < 3; indeks++) { await wypusc(); await poczekajNa("akcja"); }
      sprawdz.deepEqual((await akcje()).map(p => p.otwarty), [true, false, true, false]);
      console.log("FAIL przed poprawką", JSON.stringify(await strona.evaluate(() => proba.zmiany)), (await akcje()).map(p => p.otwarty));
      return;
    }
    sprawdz.equal(await stanSekcji(), true);
    await wypusc();
    await strona.evaluate(() => proba.wznow());
    const odswiezenia = () => strona.evaluate(() => proba.polecenia.filter(p => p.typ === "odswiez").length);
    const poczatkoweOdswiezenia = await odswiezenia();
    const poczatek = Date.now();
    await new Promise(odczekano => setTimeout(odczekano, 60000));
    sprawdz.equal(await stanSekcji(), true);
    sprawdz.deepEqual((await akcje()).map(p => p.otwarty), [true]);
    const pomiar = await strona.evaluate(() => ({ zmiany: proba.zmiany, kolejka: proba.oczekujace.length }));
    sprawdz.deepEqual(pomiar.zmiany, [["a", true, true]]);
    sprawdz.equal(pomiar.kolejka, 0);
    const liczbaOdswiezen = (await odswiezenia()) - poczatkoweOdswiezenia;
    sprawdz.ok(liczbaOdswiezen >= 55);
    console.log("PASS", Date.now() - poczatek, "ms, odświeżenia", liczbaOdswiezen, "polecenia 1, zmiany 1, kolejka 0");

    for (const opoznienie of [0, 100, 300, 750, 1500]) {
      const oczekiwany = !(await stanSekcji("b"));
      const przed = (await akcje()).length;
      await strona.evaluate(() => proba.wstrzymaj());
      await poczekajNa("odswiez");
      await strona.locator("#b-summary").click();
      await new Promise(odczekano => setTimeout(odczekano, opoznienie));
      await wypusc();
      await poczekajNa("akcja");
      sprawdz.equal(await stanSekcji("b"), oczekiwany);
      await wypusc();
      await strona.evaluate(() => proba.wznow());
      sprawdz.equal((await akcje()).length, przed + 1);
      sprawdz.equal(await stanSekcji(), true);
    }

    const przedKlawiatura = (await akcje()).length;
    await strona.locator("#a-summary").focus();
    await strona.keyboard.press("Tab");
    sprawdz.equal(await strona.locator("#c-summary").evaluate(element => element.getRootNode().activeElement === element), true);
    await strona.keyboard.press("Enter");
    sprawdz.equal(await stanSekcji("c"), true);
    await strona.keyboard.press("Space");
    sprawdz.equal(await stanSekcji("c"), false);
    await strona.locator("#pole").fill("Lokalna edycja");
    await strona.locator("#przycisk").click();
    sprawdz.equal(await stanSekcji(), true);
    sprawdz.equal((await akcje()).length, przedKlawiatura + 2);

    await strona.evaluate(() => proba.wstrzymaj());
    const przedSzybkim = (await akcje()).length;
    await strona.locator("#a-summary").click();
    await poczekajNa("akcja");
    await strona.locator("#a-summary").click();
    await strona.locator("#a-summary").click();
    await strona.locator("#a-summary").click();
    sprawdz.equal(await stanSekcji(), true);
    await wypusc();
    await poczekajNa("akcja");
    sprawdz.equal(await stanSekcji(), true, "Starsze potwierdzenie nie odwraca najnowszej intencji");
    await wypusc();
    await strona.evaluate(() => proba.wznow());
    sprawdz.deepEqual((await akcje()).slice(przedSzybkim).map(p => p.otwarty), [false, true]);

    const przedProgramowa = (await akcje()).length;
    await strona.locator("#a").evaluate(wezel => { wezel.open = false; });
    await strona.waitForFunction(() => document.getElementById("widok").shadowRoot.getElementById("a").open);
    sprawdz.equal((await akcje()).length, przedProgramowa, "Programowa zmiana i jej korekta nie wysyłają poleceń");

    await strona.evaluate(() => {
      const opozniona = proba.stan("polecenie", 100000);
      proba.zmienKarte(2);
      proba.porty.at(-1).onMessage.wyslij(opozniona);
    });
    sprawdz.equal(await stanSekcji(), false);
    await strona.evaluate(() => proba.porty.at(-1).disconnect());
    await strona.locator("#polacz").click();
    await sekcja.waitFor();
    sprawdz.equal(await stanSekcji(), false);
    await strona.reload();
    await sekcja.waitFor();
    sprawdz.equal(await stanSekcji(), false);
    console.log("PASS: opóźnienia 0/100/300/750/1500 ms, Tab/Enter/Spacja, dwie sekcje, zagnieżdżenie, edycja, seria kliknięć, starsze potwierdzenie, zmiana programowa, karta, rozłączenie, reload");
  } finally { await przegladarka.close(); }
})().catch(blad => { console.error(blad); process.exitCode = 1; });
