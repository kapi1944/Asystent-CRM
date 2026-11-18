"use strict";
const sprawdz = require("node:assert/strict");
const sciezka = require("node:path");
const { chromium: silnik } = require(process.env.ASYSTENT_PLAYWRIGHT || "playwright");
const katalog = sciezka.resolve(__dirname, "..");
(async () => {
  const przegladarka = await silnik.launch({ executablePath: process.env.ASYSTENT_CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
    args: ["--disable-background-networking", "--disable-component-update", "--host-resolver-rules=MAP * ~NOTFOUND"] });
  let liczba = 0;
  try {
    const strona = await przegladarka.newPage();
    await strona.route("**/*", trasa => trasa.fulfill({ body: "<!doctype html><html><body></body></html>", contentType: "text/html" }));
    await strona.goto("https://crm-semper.pl/cmr/wavepanel/");
    for (const nazwa of ["slowniki-pesel-dane.js", "slowniki-pesel.js", "uczestnicy.js", "statusy.js", "zgloszenia.js", "dom.js", "diagnostyka.js", "dokumenty.js"]) await strona.addScriptTag({ path: sciezka.join(katalog, nazwa) });
    const raport = async html => strona.evaluate(html => {
      document.body.innerHTML = html;
      return AsystentCRM.generujRaport(document, "https://crm-semper.pl/cmr/wavepanel/szkolenie/123/edycja?email=jan@example.pl#Jan");
    }, html);
    const przypadki = [
      ["brak tabel", "<p>Jan Kowalski</p>", wynik => sprawdz.equal(wynik.liczbaTabel, 0)],
      ["jedna tabela", "<table><tr><td>Jan</td></tr></table>", wynik => sprawdz.equal(wynik.liczbaTabel, 1)],
      ["kilka tabel", "<table></table><table></table>", wynik => sprawdz.equal(wynik.liczbaTabel, 2)],
      ["thead", "<table><thead><tr><th>Imię</th><th>Nazwisko</th></tr></thead><tbody><tr><td>Jan</td><td>Kowalski</td></tr></tbody></table>", wynik => { sprawdz.equal(wynik.tabele[0].naglowki[0][0].tekst, "Imię"); sprawdz.equal(wynik.tabele[0].rola, "lista uczestników"); }],
      ["bez thead", "<table><tr><th>Klient</th></tr><tr><td>Firma</td></tr></table>", wynik => sprawdz.equal(wynik.tabele[0].naglowki[0][0].tekst, "Klient")],
      ["label", '<form><label for="pole">Imię</label><input id="pole"></form>', wynik => { const pole = wynik.formularze[0].pola[0]; sprawdz.equal(pole.etykiety[0].tekst, "Imię"); sprawdz.equal(pole.etykiety[0].for, pole.id); }],
      ["bez label", '<form><input></form>', wynik => sprawdz.deepEqual(wynik.formularze[0].pola[0].etykiety, [])],
      ["select", '<form><label>Typ<select><option value="123">Otwarte</option><option>Jan Kowalski</option></select></label></form>', wynik => { sprawdz.equal(wynik.formularze[0].pola[0].opcje[0].tekst, "Otwarte"); sprawdz.equal(wynik.formularze[0].pola[0].opcje[1].tekst, "<REDACTED>"); }],
      ["checkbox/radio", '<form><input type="checkbox" checked value="Jan"><input type="radio" value="Kowalski"></form>', wynik => sprawdz.deepEqual(wynik.formularze[0].pola.map(pole => pole.type), ["checkbox", "radio"])],
      ["dane osobowe w komórkach i atrybutach", '<table id="Jan Kowalski" class="Firma_Klienta"><tr><td>Jan Kowalski, Firma Klienta, Ulica 12, 1234567890</td></tr></table>', wynik => sprawdz.doesNotMatch(JSON.stringify(wynik), /Jan|Kowalski|Firma_Klienta|Ulica|1234567890/)],
      ["wartości input", '<form><input value="TAJNA_WARTOSC"><textarea>TAJNE_UWAGI</textarea><input type="hidden" value="SEKRET"></form>', wynik => sprawdz.doesNotMatch(JSON.stringify(wynik), /TAJNA|TAJNE|SEKRET/)],
      ["email w tekstach i atrybutach", '<form><label>jan@example.pl<input id="jan@example.pl" name="jan@example.pl" placeholder="jan@example.pl" aria-label="jan@example.pl"></label></form><a href="mailto:jan@example.pl">jan@example.pl</a>', wynik => sprawdz.doesNotMatch(JSON.stringify(wynik), /jan@example\.pl/)],
      ["telefon i URL", '<button aria-label="+48 123 456 789">+48 123 456 789</button><a href="/szkolenie/123/edycja?nip=1234567890">Edytuj</a>', wynik => { sprawdz.doesNotMatch(JSON.stringify(wynik), /123|456|789/); sprawdz.equal(wynik.nawigacja[0].href, "/szkolenie/<ID>/edycja"); }]
    ];
    for (const [nazwa, html, zweryfikuj] of przypadki) { zweryfikuj(await raport(html)); liczba++; console.log("OK:", nazwa); }
    await strona.evaluate(() => { globalThis.chrome = { storage: { local: { get: async () => ({}), set: async () => {} } } }; });
    await require("./style.cjs")(strona);
    await strona.addScriptTag({ path: sciezka.join(katalog, "panel.js") });
    const panel = strona.locator("#asystent-crm-panel");
    await panel.waitFor();
    sprawdz.equal(await panel.locator("#sekcja-diagnostyki").isVisible(), false);
    await panel.locator("summary").filter({ hasText: "Historia i ustawienia" }).click();
    await panel.locator("#tryb-interfejsu").selectOption("zaawansowany");
    await panel.locator("#tryb-diagnostyczny").check();
    await panel.locator("#analizuj").click();
    await panel.locator("#analizuj").click();
    await require("./style.cjs")(strona);
    await strona.addScriptTag({ path: sciezka.join(katalog, "panel.js") });
    sprawdz.equal(await panel.count(), 1);
    sprawdz.equal(await panel.locator("#sekcja-diagnostyki").count(), 1);
    const wynik = JSON.parse(await panel.locator("#raport-diagnostyczny").inputValue());
    sprawdz.equal(wynik.obserwator.aktywny, true);
    await panel.locator("#tryb-diagnostyczny").uncheck();
    sprawdz.equal(await panel.locator("#raport-diagnostyczny").inputValue(), "");
    liczba++; console.log("OK: ponowna diagnostyka nie duplikuje UI; przełącznik, raport, obserwator i czyszczenie");
    console.log(`${liczba}/${liczba} testów diagnostyki zaliczonych`);
  } finally { await przegladarka.close(); }
})().catch(blad => { console.error(blad); process.exitCode = 1; });
