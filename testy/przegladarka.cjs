"use strict";
// Lokalny test na syntetycznym DOM. Wszystkie żądania strony są przechwytywane.
const sprawdz = require("node:assert/strict");
const sciezka = require("node:path");
const pliki = require("node:fs");
const { chromium: silnik } = require(process.env.ASYSTENT_PLAYWRIGHT || "playwright");
const katalog = sciezka.resolve(__dirname, "..");
const dokument = `<!doctype html><html lang="pl"><meta charset="utf-8"><title>Test lokalny CRM</title>
<style>body{font:16px Arial;margin:24px;padding-right:400px}table{border-collapse:collapse}td,th{padding:12px;border:1px solid #ccc}label{display:block;margin:12px 0}input{padding:8px}</style>
<h1>Test lokalny — uczestnicy</h1>
<a href="/cmr/wavepanel/?test=klient">Dodaj nowego klienta</a>
<table id="lista"><thead><tr><th>Imię</th><th>Nazwisko</th></tr></thead><tbody>
<tr><td>Maciej</td><td>Kowalski</td></tr><tr><td>Bartosz</td><td>Omielańczyk</td></tr><tr><td>Łukasz</td><td>Czempas</td></tr><tr><td>Piotr</td><td>Kowalski</td></tr></tbody></table>
<form id="formularz"><label>Firma <input id="firma" name="firma"></label><label>NIP <input id="nip" name="nip" pattern="[0-9]{10}"></label>
<label>Miasto <input id="miasto" name="miasto"></label><label>Zgoda <input id="zgoda" type="checkbox"></label>
<label>Typ <select id="typ"><option value="otwarte">Otwarte</option><option value="zamkniete">Zamknięte</option></select></label>
<button type="submit">Zapisz</button></form></html>`;

(async () => {
  const przegladarka = await silnik.launch({ executablePath: process.env.ASYSTENT_CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
    args: ["--disable-background-networking", "--disable-component-update", "--host-resolver-rules=MAP * ~NOTFOUND"] });
  try {
    const kontekst = await przegladarka.newContext({ viewport: { width: 1280, height: 900 } });
    await kontekst.route("**/*", trasa => trasa.fulfill({ status: 200, contentType: "text/html", body: dokument }));
    const strona = await kontekst.newPage();
    const bledy = [];
    strona.on("pageerror", blad => bledy.push(blad.message));
    await strona.addInitScript(() => {
      const zapis = JSON.parse(localStorage.getItem("test-pamieci") || "{}");
      globalThis.chrome = { storage: { local: {
        get: async klucze => Object.fromEntries(klucze.map(klucz => [klucz, zapis[klucz]])),
        set: async dane => { Object.assign(zapis, dane); localStorage.setItem("test-pamieci", JSON.stringify(zapis)); },
        remove: async klucz => { delete zapis[klucz]; localStorage.setItem("test-pamieci", JSON.stringify(zapis)); }
      } } };
      globalThis.liczbaZapisow = 0;
      document.addEventListener("submit", zdarzenie => { zdarzenie.preventDefault(); globalThis.liczbaZapisow++; });
    });
    const wstrzyknij = async () => {
      await strona.addStyleTag({ path: sciezka.join(katalog, "wyroznienia.css") });
      await require("./style.cjs")(strona);
      for (const nazwa of ["slowniki-pesel-dane.js", "slowniki-pesel.js", "uczestnicy.js", "statusy.js", "zgloszenia.js", "dom.js", "diagnostyka.js", "dokumenty.js", "panel.js"]) await strona.addScriptTag({ path: sciezka.join(katalog, nazwa) });
      await strona.locator("#asystent-crm-panel").waitFor();
    };
    await strona.goto("https://crm-semper.pl/cmr/wavepanel/?test=uczestnicy");
    await wstrzyknij();
    const panel = strona.locator("#asystent-crm-panel");
    await panel.locator("#ustawienia-uczestnikow > summary").click();
    if (!(await panel.locator("#tabela").isVisible())) await panel.locator("#ustawienia-uczestnikow > summary").click();
    await panel.locator("#tabela").selectOption("0");
    sprawdz.equal(await panel.locator("#nazwa").inputValue(), "0");
    sprawdz.equal(await panel.locator("#nazwisko").inputValue(), "1");
    await panel.locator("#faktyczna").fill("Kowalski Maciej\nBartosz Omielańczyk\nŁukasz Czempass\nMarek Nowak");
    await panel.locator("#analizuj-liste").click();
    await panel.locator("#porownaj").click();
    sprawdz.equal(await strona.locator("tr.asystent-crm-zgodny").count(), 2);
    sprawdz.equal(await strona.locator("tr.asystent-crm-weryfikacja").count(), 1);
    sprawdz.equal(await strona.locator("tr.asystent-crm-brak").count(), 1);
    sprawdz.match(await panel.locator("#wynik").innerText(), /Nieznalezione w CRM: 1/);
    sprawdz.equal(await strona.locator("#lista tbody tr").count(), 4);
    console.log("OK: porównanie, kolory całych wierszy, podsumowanie, brak zmiany danych");
    await strona.addScriptTag({ path: sciezka.join(katalog, "panel.js") });
    sprawdz.equal(await strona.locator("#asystent-crm-panel").count(), 1);
    await panel.locator("#faktyczna").fill("Maciej Kowalski\nBartosz Omielańczyk\nŁukasz Czempas\nPiotr Kowalski");
    await panel.locator("#analizuj-liste").click();
    await panel.locator("#porownaj").click();
    sprawdz.equal(await strona.locator("tr.asystent-crm-zgodny").count(), 4);
    sprawdz.equal(await strona.locator("tr.asystent-crm-brak").count(), 0);
    await strona.locator("#lista tbody tr").first().locator("td").first().evaluate(komorka => { komorka.textContent = "Marek"; });
    await strona.waitForFunction(() => !document.querySelector("tr.asystent-crm-zgodny"));
    sprawdz.match(await panel.locator("#alert").innerText(), /zmieniła się/);
    console.log("OK: brak duplikacji panelu, ponowne porównanie i unieważnienie po zmianie DOM");
    await panel.locator("#narzedzia-diagnostyczne > summary").click();
    await panel.locator("summary").filter({ hasText: "Historia i ustawienia" }).click();
    await panel.locator("#tryb-interfejsu").selectOption("zaawansowany");
    await panel.locator("#tryb-diagnostyczny").check();
    await strona.waitForFunction(() => JSON.parse(localStorage.getItem("test-pamieci")).asystentUstawienia.trybDiagnostyczny === true);
    await panel.locator("#zwin").click();
    await panel.locator("#panel").waitFor({ state: "hidden" });
    sprawdz.equal(await panel.locator("#panel").isVisible(), false);
    await strona.reload();
    await wstrzyknij();
    await panel.locator("#panel").waitFor({ state: "hidden" });
    sprawdz.equal(await panel.locator("#panel").isVisible(), false);
    await panel.locator("#rozwin").click();
    await panel.locator("#panel").waitFor({ state: "visible" });
    sprawdz.equal(await panel.locator("#panel").isVisible(), true);
    await panel.locator("#narzedzia-diagnostyczne > summary").click();
    sprawdz.equal(await panel.locator("#sekcja-diagnostyki").isVisible(), true);
    await panel.locator("summary").filter({ hasText: "Historia i ustawienia" }).click();
    sprawdz.equal(await panel.locator("#tryb-diagnostyczny").isChecked(), true);
    await panel.locator("#tryb-diagnostyczny").uncheck();
    console.log("OK: zwijanie, rozwijanie i pamięć po odświeżeniu");
    await panel.locator("#importer summary").click();
    await panel.locator("#wiadomosc").fill("Dane firmy/faktury:\nFirma: Test lokalny\nNIP: 123-456-78-90\nMiasto: Poznań");
    await panel.locator("#parsuj").click();
    await panel.locator("#przygotuj").click();
    const przypisania = panel.locator(".przypisanie");
    sprawdz.equal(await przypisania.count(), 3);
    await panel.locator("#wypelnij").click();
    sprawdz.equal(await strona.locator("#firma").inputValue(), "");
    await przypisania.locator("input[type=checkbox]").evaluateAll(pola => pola.forEach(pole => { pole.checked = true; }));
    await strona.evaluate(() => { globalThis.liczbaZdarzen = 0; document.getElementById("formularz").addEventListener("change", () => globalThis.liczbaZdarzen++); });
    await panel.locator("#wypelnij").click();
    sprawdz.equal(await strona.locator("#firma").inputValue(), "Test lokalny");
    sprawdz.equal(await strona.locator("#nip").inputValue(), "1234567890");
    sprawdz.equal(await strona.locator("#miasto").inputValue(), "Poznań");
    sprawdz.equal(await strona.evaluate(() => globalThis.liczbaZdarzen), 3);
    sprawdz.equal(await strona.evaluate(() => globalThis.liczbaZapisow), 0);
    console.log("OK: jawna akceptacja przypisań, natywne zdarzenia i brak zapisu formularza");
    await strona.evaluate(() => {
      const asystent = globalThis.AsystentCRM;
      const pole = document.getElementById("zgoda");
      asystent.wpiszWartosc(pole, asystent.przygotujWartosc(pole, "Tak"));
      const wybor = document.getElementById("typ");
      asystent.wpiszWartosc(wybor, asystent.przygotujWartosc(wybor, "Zamknięte"));
    });
    sprawdz.equal(await strona.locator("#zgoda").isChecked(), true);
    sprawdz.equal(await strona.locator("#typ").inputValue(), "zamkniete");
    await panel.locator("#przygotuj").click();
    await przypisania.locator("input[type=checkbox]").evaluateAll(pola => pola.forEach(pole => { pole.checked = true; }));
    await strona.locator("#firma").fill("Zmieniono po podglądzie");
    await panel.locator("#wypelnij").click();
    sprawdz.equal(await strona.locator("#firma").inputValue(), "Zmieniono po podglądzie");
    sprawdz.match(await panel.locator("#alert").innerText(), /zmieniła się od przygotowania/);
    console.log("OK: select, checkbox i ochrona przed nadpisaniem zmiany po podglądzie");
    await strona.evaluate(() => history.pushState({}, "", "?test=inny-widok"));
    await strona.waitForFunction(() => document.querySelector("#asystent-crm-panel").shadowRoot.getElementById("alert").textContent.includes("Zmieniono widok"));
    sprawdz.equal(await panel.locator("#tabela").inputValue(), "0");
    sprawdz.match(await panel.locator("#status-odczytu").textContent(), /Odczytano: 4 uczestników/);
    sprawdz.equal(await strona.locator("#asystent-crm-panel").count(), 1);
    await panel.locator("summary").filter({ hasText: "Nawigacja CRM" }).click();
    sprawdz.equal(await panel.locator("#nawigacja a").count(), 1);
    sprawdz.match(await panel.locator("#nawigacja a").getAttribute("href"), /test=klient/);
    await strona.locator("body > a").evaluate(odnosnik => odnosnik.after(odnosnik.cloneNode(true)));
    await strona.waitForFunction(() => document.querySelector("#asystent-crm-panel").shadowRoot.getElementById("nawigacja").querySelectorAll("a").length === 0);
    console.log("OK: zmiana URL bez przeładowania oraz odrzucenie niejednoznacznej nawigacji");
    await strona.locator("#asystent-crm-panel").evaluate(gospodarz => gospodarz.remove());
    await panel.waitFor();
    sprawdz.equal(await strona.locator("#asystent-crm-panel").count(), 1);
    if (!(await panel.locator("#tabela").isVisible())) await panel.locator("#ustawienia-uczestnikow > summary").click();
    await panel.locator("#tabela").selectOption("0");
    await panel.locator("#faktyczna").fill("Jan\nMarek Nowak");
    await panel.locator("#analizuj-liste").click();
    await panel.locator("#porownaj").click();
    sprawdz.match(await panel.locator("#alert").innerText(), /Wiersz 1/);
    sprawdz.equal(await strona.locator("tr.asystent-crm-brak").count(), 0);
    await panel.locator("#faktyczna").fill("");
    await panel.locator("#analizuj-liste").click();
    await panel.locator("#porownaj").click();
    sprawdz.match(await panel.locator("#alert").innerText(), /co najmniej jedną/);
    sprawdz.equal(await strona.locator("tr.asystent-crm-brak").count(), 0);
    console.log("OK: odtworzenie usuniętego panelu, odrzucenie błędnej i pustej listy");
    await panel.locator("#faktyczna").fill("Kowalski Maciej\nBartosz Omielańczyk\nŁukasz Czempass\nMarek Nowak");
    await panel.locator("#analizuj-liste").click();
    await panel.locator("#porownaj").click();
    await panel.locator("#importer summary").click();
    await panel.locator("summary").filter({ hasText: "Nawigacja CRM" }).click();
    await strona.screenshot({ path: sciezka.join(__dirname, "podglad.png"), fullPage: true });
    sprawdz.deepEqual(bledy, []);
    console.log("OK: brak wyjątków JavaScript; podgląd zapisany w testy/podglad.png");
    await strona.locator("#lista th").first().evaluate(komorka => { komorka.textContent = "Inna kolumna"; });
    await strona.waitForFunction(() => document.querySelector("#asystent-crm-panel").shadowRoot.getElementById("tabela").value === "");
    sprawdz.equal(await strona.locator("tr.asystent-crm-zgodny").count(), 0);
    console.log("OK: zmiana nagłówków wymusza ponowny wybór tabeli i usuwa wynik");
    await strona.locator("#lista th").first().evaluate(komorka => { komorka.textContent = "Imię"; });
    await strona.waitForFunction(() => document.querySelector("#asystent-crm-panel").shadowRoot.getElementById("tabela").options[1].textContent.includes("Imię"));
    await panel.locator("#tabela").selectOption("0");
    await panel.locator("#analizuj-liste").click();
    await panel.locator("#porownaj").click();
    await panel.locator("#zamien-wszystkie").click();
    sprawdz.equal(await panel.locator("#wynik").innerText(), "", "zamiana całej listy unieważnia porównanie");
    await panel.locator("#porownaj").click();
    await panel.locator("#analizuj-liste").click();
    sprawdz.equal(await panel.locator("#wynik").innerText(), "", "ponowna analiza usuwa wynik poprzednich decyzji");
    await panel.locator("#wyczysc").click();
    await panel.locator("#odczytaj").click();
    sprawdz.match(await panel.locator("#lista-crm").innerText(), /Odczytano 4/);
    await strona.locator("#lista tbody tr").last().evaluate(wiersz => wiersz.remove());
    await strona.waitForFunction(() => document.querySelector("#asystent-crm-panel").shadowRoot.getElementById("lista-crm").textContent.includes("Odczytano 3"), null, { timeout: 3000 });
    await panel.locator("#odczytaj").click();
    sprawdz.match(await panel.locator("#lista-crm").innerText(), /Odczytano 3/);
    await strona.locator("#lista tbody tr").last().evaluate(wiersz => { wiersz.style.display = "none"; });
    await strona.waitForFunction(() => document.querySelector("#asystent-crm-panel").shadowRoot.getElementById("lista-crm").textContent.includes("Odczytano 2"), null, { timeout: 3000 });
    await panel.locator("#odczytaj").click();
    sprawdz.match(await panel.locator("#lista-crm").innerText(), /Odczytano 2/);
    await strona.locator("#lista td").first().evaluate(komorka => {
      const pole = document.createElement("input"); pole.value = komorka.textContent; komorka.replaceChildren(pole);
    });
    await panel.locator("#porownaj").click();
    sprawdz.match(await panel.locator("#wynik").innerText(), /PORÓWNANIE UCZESTNIKÓW/);
    await strona.locator("#lista input").evaluate(pole => { pole.value = "Anna"; pole.dispatchEvent(new Event("change", { bubbles: true })); });
    sprawdz.equal(await panel.locator("#wynik").innerText(), "", "change bez input unieważnia porównanie od razu");
    sprawdz.equal(await panel.locator("#lista-crm").innerText(), "");
    sprawdz.deepEqual(bledy, []);
    console.log("OK: zamiana zbiorcza, ponowna analiza, usunięcie wiersza bez porównania, filtr style i change unieważniają nieaktualne dane panelu");
    const manifest = JSON.parse(pliki.readFileSync(sciezka.join(katalog, "manifest.json"), "utf8"));
    sprawdz.equal(manifest.manifest_version, 3);
    sprawdz.deepEqual(manifest.permissions, ["storage", "sidePanel", "alarms"]);
    sprawdz.deepEqual(manifest.content_scripts[0].matches, ["https://crm-semper.pl/cmr/wavepanel/*"]);
    for (const plik of [...manifest.content_scripts[0].js, ...manifest.content_scripts[0].css]) sprawdz.ok(pliki.existsSync(sciezka.join(katalog, plik)));
    console.log("OK: manifest i komplet plików rozszerzenia");
  } finally { await przegladarka.close(); }
})().catch(blad => { console.error(blad); process.exitCode = 1; });
