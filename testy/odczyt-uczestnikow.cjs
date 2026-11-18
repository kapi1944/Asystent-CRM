"use strict";
const sprawdz = require("node:assert/strict");
const sciezka = require("node:path");
const { chromium: silnik } = require(process.env.ASYSTENT_PLAYWRIGHT || "playwright");
const naglowek = "<tr><th>Imię</th><th>Nazwisko</th></tr>";
const wiersz = "<tr><td>Anna</td><td>Testowa</td></tr>";
const tabela = (naglowki = naglowek, dane = wiersz) => `<table id="lista"><thead>${naglowki}</thead><tbody>${dane}</tbody></table>`;
(async () => {
  const przegladarka = await silnik.launch({ executablePath: process.env.ASYSTENT_CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
    args: ["--disable-background-networking", "--disable-component-update", "--host-resolver-rules=MAP * ~NOTFOUND"] });
  try {
    const strona = await przegladarka.newPage();
    const bledy = []; strona.on("pageerror", blad => bledy.push(blad.message));
    await strona.route("**/*", trasa => trasa.fulfill({ contentType: "text/html; charset=utf-8", body: "<!doctype html><h1>Uczestnicy</h1><main></main>" }));
    await strona.goto("https://crm-semper.pl/cmr/wavepanel/?termin=1");
    await strona.evaluate(() => { globalThis.chrome = { storage: { local: { get: async () => ({}), set: async () => {}, remove: async () => {} } } }; });
    for (const nazwa of ["slowniki-pesel-dane.js", "slowniki-pesel.js", "uczestnicy.js", "statusy.js", "zgloszenia.js", "dom.js", "diagnostyka.js", "dokumenty.js"]) await strona.addScriptTag({ path: sciezka.resolve(__dirname, "..", nazwa) });
    const przypadki = [
      ["A standardowa", tabela(), 1],
      ["B wielopoziomowa", tabela('<tr><th colspan="2">Osoba</th></tr>' + naglowek), 1],
      ["C colspan techniczny", tabela('<tr><th colspan="2">Opcje</th><th>Imię</th><th>Nazwisko</th></tr>', '<tr><td colspan="2"><button>Edytuj</button></td><td>Anna</td><td>Testowa</td></tr>'), 1],
      ["D rowspan nagłówka i firmy", tabela('<tr><th rowspan="2">Firma</th><th colspan="2">Osoba</th></tr>' + naglowek, '<tr><td rowspan="2">Firma fikcyjna</td><td>Anna</td><td>Testowa</td></tr><tr><td>Jan</td><td>Próbny</td></tr>'), 2],
      ["E ukryta kolumna", tabela('<tr><th hidden>Techniczna</th><th>Imię</th><th>Nazwisko</th></tr>', '<tr><td hidden>123</td><td>Anna</td><td>Testowa</td></tr>'), 1],
      ["F HTML i techniczne", tabela('<tr><th></th><th><span>Imię</span></th><th>Nazwisko</th></tr>', '<tr><td><button>Usuń</button></td><td><span>Anna</span><button>Edytuj</button></td><td>Testowa</td></tr>'), 1],
      ["G kolejność", tabela('<tr><th>Nazwisko</th><th>Status</th><th>Imię</th></tr>', '<tr><td>Testowa</td><td>Aktywny</td><td>Anna</td></tr>'), 1],
      ["H pusta", tabela(naglowek, ""), 0],
      ["I osiem", tabela(naglowek, wiersz.repeat(8)), 8],
      ["J pięćdziesiąt", tabela(naglowek, wiersz.repeat(50)), 50],
      ["TD", '<table id="lista"><tr><td colspan="2">Dane</td></tr><tr><td>Imię</td><td>Nazwisko</td></tr>' + wiersz + '</table>', 1],
      ["podsumowanie, szablon, powtórny nagłówek", tabela(naglowek, wiersz + '<tr hidden><td>Ukryty</td><td>Szablon</td></tr>' + naglowek + '<tr><td colspan="2">Razem: 1</td></tr>'), 1],
      ["rowspan zero", tabela('<tr><th>Firma</th><th>Imię</th><th>Nazwisko</th></tr>', '<tr><td rowspan="0">Firma</td><td>Anna</td><td>Testowa</td></tr><tr><td>Jan</td><td>Próbny</td></tr>'), 2]
    ];
    for (const [nazwa, html, liczba] of przypadki) {
      const wynik = await strona.evaluate(html => {
        document.querySelector("main").innerHTML = html;
        const opis = AsystentCRM.znajdzTabele()[0];
        const przed = opis.tabela.outerHTML;
        const osoby = AsystentCRM.odczytajUczestnikow(opis, opis.mapowanie["imię"], opis.mapowanie.nazwisko, true);
        return { liczba: osoby.length, imie: osoby[0]?.firstName, nazwisko: osoby[0]?.lastName, niezmieniona: przed === opis.tabela.outerHTML, unikalne: new Set(osoby.map(osoba => osoba.element)).size };
      }, html);
      sprawdz.equal(wynik.liczba, liczba, nazwa); sprawdz.equal(wynik.unikalne, liczba, nazwa); sprawdz.ok(wynik.niezmieniona, nazwa);
      if (liczba) { sprawdz.equal(wynik.imie, "Anna", nazwa); sprawdz.equal(wynik.nazwisko, "Testowa", nazwa); }
      console.log("OK:", nazwa);
    }
    for (const html of [tabela(naglowek, '<tr><td colspan="2">Anna Testowa</td></tr>'), tabela(naglowek, '<tr><td rowspan="2">Anna</td><td>Testowa</td></tr><tr><td>Próbna</td></tr>'), tabela(naglowek, '<tr><td>Anna</td></tr>')]) {
      sprawdz.equal(await strona.evaluate(html => {
        document.querySelector("main").innerHTML = html;
        try { AsystentCRM.odczytajUczestnikow(AsystentCRM.znajdzTabele()[0], 0, 1, true); return false; } catch (blad) { return blad.wymagaMapowania === true; }
      }, html), true);
    }
    console.log("OK: O niejednoznaczne dane są blokowane");
    const wynikCRM = await strona.evaluate(() => {
      document.querySelector("main").innerHTML = `<table><thead><tr><th rowspan="2">Opcje</th><th rowspan="2">Hotel</th><th rowspan="2">Firma / Odbiorca</th><th colspan="2">Uczestnik</th><th rowspan="2">Stan.</th><th rowspan="2">Kier.</th><th rowspan="2">Mat.</th><th rowspan="2">Kontakt</th><th rowspan="2">Status</th></tr><tr><th>Imię</th><th>Nazwisko</th></tr></thead><tbody>${'<tr><td><button>Edytuj</button></td><td>Hotel próbny</td><td>Firma fikcyjna</td><td>Anna</td><td>Testowa</td><td>pracownik</td><td><input type="checkbox" checked></td><td>Tak</td><td>test@example.invalid</td><td>Aktywny</td></tr>'.repeat(8)}</tbody></table>`;
      const opis = AsystentCRM.znajdzTabele()[0];
      const osoby = AsystentCRM.odczytajUczestnikow(opis, opis.mapowanie["imię"], opis.mapowanie.nazwisko);
      return { mapowanie: opis.mapowanie, liczba: osoby.length, dane: osoby[0].daneCRM };
    });
    sprawdz.deepEqual(wynikCRM.mapowanie, { "imię": 3, nazwisko: 4 }); sprawdz.equal(wynikCRM.liczba, 8);
    sprawdz.deepEqual(wynikCRM.dane, { firma: "Firma fikcyjna", hotel: "Hotel próbny", stanowisko: "pracownik", kierownik: true, materialy: "Tak", kontakt: "test@example.invalid", status: "Aktywny" });
    console.log("OK: zgłoszony zestaw 10 kolumn, pola opcjonalne, osiem osób; syntetyczny DOM");
    await strona.evaluate(html => { document.querySelector("main").innerHTML = html; }, tabela(naglowek, wiersz.repeat(8)));
    await require("./style.cjs")(strona);
    await strona.addScriptTag({ path: sciezka.resolve(__dirname, "..", "panel.js") });
    const panel = strona.locator("#asystent-crm-panel");
    const czekaj = liczba => strona.waitForFunction(liczba => document.querySelector("#asystent-crm-panel").shadowRoot.querySelector("#status-odczytu").textContent.includes(`Odczytano: ${liczba} uczestników`), liczba);
    await czekaj(8);
    await panel.locator("#ustawienia-uczestnikow > summary").click();
    await panel.locator("#ustawienia-uczestnikow").screenshot({ path: sciezka.resolve(__dirname, "odczyt-uczestnikow.png") });
    await panel.locator("#ustawienia-uczestnikow > summary").click();
    await strona.evaluate(wiersz => document.querySelector("#lista tbody").insertAdjacentHTML("beforeend", wiersz), wiersz);
    await czekaj(9);
    await strona.evaluate(() => document.querySelector("#lista tbody tr").remove()); await czekaj(8);
    await strona.evaluate(() => { const nowa = document.querySelector("#lista").cloneNode(true); nowa.id = "druga"; document.querySelector("main").append(nowa); });
    await strona.waitForFunction(() => document.querySelector("#asystent-crm-panel").shadowRoot.querySelector("#status-odczytu").textContent.includes("kilka"));
    await panel.locator("#ustawienia-uczestnikow > summary").click();
    await panel.locator("#tabela").selectOption("1"); await czekaj(8);
    await strona.evaluate(() => { const stara = document.querySelector("#druga"); const nowa = stara.cloneNode(true); nowa.querySelector("tbody tr").remove(); stara.replaceWith(nowa); });
    await czekaj(7); sprawdz.equal(await panel.locator("#tabela").inputValue(), "1");
    await strona.evaluate(() => { const obca = document.createElement("table"); obca.innerHTML = "<tr><td>Obca</td></tr>"; document.querySelector("main").prepend(obca); });
    await strona.waitForFunction(() => document.querySelector("#asystent-crm-panel").shadowRoot.querySelector("#tabela").value === "2");
    await strona.evaluate(html => { history.pushState({}, "", "?termin=2"); document.querySelector("main").innerHTML = html; }, tabela(naglowek, wiersz));
    await czekaj(1);
    await strona.evaluate(() => { document.querySelector("#lista tbody td").textContent = "Ewa"; });
    await strona.waitForFunction(() => document.querySelector("#asystent-crm-panel").shadowRoot.querySelector("#lista-crm").textContent.includes("Ewa"));
    const raport = await strona.evaluate(() => AsystentCRM.generujRaport(document, location.href));
    sprawdz.equal(raport.tabele[0].odczyt.liczba, 1);
    sprawdz.ok(!JSON.stringify(raport).includes("Testowa")); sprawdz.ok(!JSON.stringify(raport).includes("Ewa"));
    await strona.evaluate(() => document.querySelector("#lista thead tr").insertAdjacentHTML("beforeend", "<th>Imię</th>"));
    await strona.waitForFunction(() => document.querySelector("#asystent-crm-panel").shadowRoot.querySelector("#tabela").value === "");
    await panel.locator("#tabela").selectOption("0");
    sprawdz.match(await panel.locator("#status-odczytu").textContent(), /WYMAGA MAPOWANIA/);
    await panel.locator("#nazwa").selectOption("0"); await panel.locator("#nazwisko").selectOption("1");
    await panel.locator("#odczytaj").click(); await czekaj(1);
    await strona.evaluate(html => { document.querySelector("main").innerHTML = html; history.pushState({}, "", "?termin=3"); }, tabela(naglowek, ""));
    await czekaj(0); await panel.locator("#odczytaj").click(); await czekaj(0);
    await strona.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true })));
    await strona.evaluate(wiersz => document.querySelector("#lista tbody").insertAdjacentHTML("beforeend", wiersz), wiersz);
    await strona.evaluate(() => window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }))); await czekaj(1);
    sprawdz.deepEqual(bledy, []);
    console.log("OK: K–N automatyka, wiele tabel, ręczny wybór, AJAX, zmiana indeksu, termin, edycja; diagnostyka bez danych osobowych");
  } finally { await przegladarka.close(); }
})().catch(blad => { console.error(blad); process.exitCode = 1; });
