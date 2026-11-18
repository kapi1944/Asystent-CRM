"use strict";
const sprawdz = require("node:assert/strict");
const sciezka = require("node:path");
const pliki = require("node:fs");
const { chromium: silnik } = require(process.env.ASYSTENT_PLAYWRIGHT || "playwright");
const katalog = sciezka.resolve(__dirname, "..");
(async () => {
  const przegladarka = await silnik.launch({ executablePath: process.env.ASYSTENT_CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
    args: ["--disable-background-networking", "--disable-component-update", "--host-resolver-rules=MAP * ~NOTFOUND"] });
  try {
    const strona = await przegladarka.newPage({ viewport: { width: 1280, height: 900 } });
    const bledy = []; strona.on("pageerror", blad => bledy.push(blad.message));
    await strona.route("**/*", trasa => {
      const nazwa = new URL(trasa.request().url()).pathname.split("/").pop();
      const lokalny = ["program-generator.html", "program-generator.css", "program-generator.js", "program-parser.js", "system-wizualny.css"].includes(nazwa);
      trasa.fulfill({ contentType: lokalny ? nazwa.endsWith("css") ? "text/css" : nazwa.endsWith("js") ? "application/javascript" : "text/html" : "text/html",
        body: lokalny ? pliki.readFileSync(sciezka.join(katalog, nazwa), "utf8") : "<!doctype html><h1>Neutralny test panelu</h1>" });
    });
    await strona.addInitScript(() => {
      const zapis = JSON.parse(localStorage.getItem("pamiec") || "{}");
      globalThis.chrome = { runtime: { sendMessage: async wiadomosc => { globalThis.wiadomoscGeneratora = wiadomosc; return { otwarto: true }; } }, storage: { local: {
        get: async () => zapis, set: async dane => { Object.assign(zapis, dane); localStorage.setItem("pamiec", JSON.stringify(zapis)); }, remove: async () => {}
      } } };
    });
    const uruchom = async () => {
      await require("./style.cjs")(strona);
      for (const nazwa of ["slowniki-pesel-dane.js", "slowniki-pesel.js", "uczestnicy.js", "statusy.js", "zgloszenia.js", "dom.js", "diagnostyka.js", "dokumenty.js", "panel.js"]) await strona.addScriptTag({ path: sciezka.join(katalog, nazwa) });
      await strona.locator("#asystent-crm-panel").waitFor();
    };
    await strona.goto("https://crm-semper.pl/cmr/wavepanel/"); await uruchom();
    const panel = strona.locator("#asystent-crm-panel");
    await panel.locator("summary").filter({ hasText: "Historia i ustawienia" }).click();
    await panel.locator("#tryb-interfejsu").selectOption("zaawansowany");
    await panel.locator("#dokumenty > summary").click();
    sprawdz.equal(await panel.locator(".druki button").count(), 0);
    sprawdz.equal(await panel.locator("#generator").count(), 0);
    sprawdz.equal(await strona.locator("#asystent-crm-pasek-drukow").count(), 0);
    await strona.evaluate(() => {
      globalThis.wywolaniaTestowe = [];
      const kontener = document.createElement("div");
      kontener.id = "pasek-crm";
      for (let indeks = 0; indeks < 9; indeks++) {
        const kontrolka = document.createElement("button");
        kontrolka.type = "button";
        kontrolka.textContent = "Akcja testowa " + indeks;
        kontrolka.addEventListener("click", () => globalThis.wywolaniaTestowe.push(indeks));
        kontener.append(kontrolka);
      }
      const tabela = document.createElement("table"); tabela.innerHTML = "<thead><tr><th>Imię</th><th>Nazwisko</th></tr></thead><tbody></tbody>";
      document.body.append(tabela, kontener);
    });
    await panel.getByText("Przypisanie istniejących akcji CRM", { exact: true }).click();
    await panel.locator("#odswiez-akcje").click();
    for (let indeks = 0; indeks < 9; indeks++) await panel.locator("#przypisania-drukow select").nth([0,2,3,4,6,7,8,10,11][indeks]).selectOption(String(indeks));
    const pasek = strona.locator("#pasek-crm #asystent-crm-pasek-drukow");
    sprawdz.equal(await pasek.count(), 1);
    sprawdz.equal(await strona.locator("#pasek-crm > button").count(), 9);
    sprawdz.equal(await strona.locator("#pasek-crm > button:visible").count(), 0);
    await pasek.locator("#logo-dol").click();
    for (const rodzaj of ["lista", "ankieta", "karta"]) await pasek.locator("#druk-" + rodzaj).click();
    for (const nazwa of ["lista", "ankieta", "karta"]) await pasek.locator("#logo-" + nazwa).click();
    sprawdz.deepEqual(await strona.evaluate(() => globalThis.wywolaniaTestowe), [0,3,6,2,5,8]);
    await strona.evaluate(() => { globalThis.wywolaniaTestowe = []; });
    await pasek.locator("#logo-gora").click();
    await pasek.locator("#logo-wszystkie").click();
    sprawdz.deepEqual(await strona.evaluate(() => globalThis.wywolaniaTestowe), [1,4,7]);
    await pasek.locator("#generator").click();
    sprawdz.deepEqual(await strona.evaluate(() => globalThis.wiadomoscGeneratora), { akcja: "otworzGeneratorProgramu" });
    await strona.evaluate(() => { const ozdobnik = document.createElement("span"); ozdobnik.textContent = " "; document.querySelector("#pasek-crm").append(ozdobnik); });
    await strona.waitForTimeout(400);
    sprawdz.equal(await pasek.count(), 1);
    sprawdz.equal(await strona.locator("#pasek-crm > button:visible").count(), 0);
    await strona.evaluate(() => { document.querySelector("#pasek-crm > button").remove(); });
    await pasek.waitFor({ state: "detached" });
    sprawdz.equal(await strona.locator("#pasek-crm > button:visible").count(), 8);
    await strona.reload(); await uruchom();
    sprawdz.equal(await panel.locator("#logo-dol").count(), 0);
    sprawdz.equal(await strona.locator("#asystent-crm-pasek-drukow").count(), 0);
    await strona.setViewportSize({ width: 240, height: 400 });
    sprawdz.equal(await panel.locator(".druki").count(), 0);
    await strona.setViewportSize({ width: 1280, height: 900 });
    await strona.goto("https://lokalny.test/program-generator.html");
    const tekst = "Komunikacja\nCel szkolenia: Nauka\nModuł 1: Praktyka 45 min\nNieznana treść <img src=x onerror=alert(1)>\n- Pierwszy punkt\n1.1.1 Podpunkt";
    await strona.locator("#zrodlo").fill(tekst); await strona.locator("#parsuj-program").click();
    sprawdz.equal(await strona.locator("#tytul").inputValue(), "Komunikacja");
    sprawdz.equal(await strona.locator(".blok").count(), 2);
    const modul = strona.locator(".blok").nth(1);
    await modul.getByLabel("Tytuł bloku").fill("Zmieniony moduł");
    await modul.getByLabel("Czas trwania (minuty)").fill("90");
    await modul.getByRole("button", { name: "Dodaj punkt", exact: true }).click();
    sprawdz.equal(await modul.locator(".punkt").count(), 3);
    await modul.locator(".punkt").last().locator("textarea").fill("Nowy punkt");
    await modul.locator(".punkt").first().getByText("Dodaj podpunkt", { exact: true }).click();
    sprawdz.equal(await modul.locator(".punkt").count(), 4);
    await modul.locator(".punkt").nth(1).getByText("Usuń punkt", { exact: true }).click();
    await modul.getByText("Moduł wyżej", { exact: true }).click();
    await strona.locator("#tryb-podglad").click();
    const podglad = await strona.locator("#podglad").innerText();
    for (const tresc of ["Zmieniony moduł", "90 min", "Nieznana treść <img", "Nowy punkt"]) sprawdz.ok(podglad.includes(tresc));
    sprawdz.equal(await strona.locator("#podglad img").count(), 0);
    sprawdz.equal(await strona.locator("#zrodlo").inputValue(), tekst);
    await strona.locator("#tryb-edycja").click();
    sprawdz.equal(await strona.locator(".blok").first().getByLabel("Tytuł bloku").inputValue(), "Zmieniony moduł");
    await strona.locator("#tryb-podglad").click();
    await strona.screenshot({ path: sciezka.join(katalog, "testy/program-podglad.png"), fullPage: true });
    sprawdz.deepEqual(bledy, []);
    console.log("OK: rzeczywisty pasek CRM, oryginalne druki, logo, brak duplikatów panelu, usunięcie paska, generator, pamięć i bezpieczny podgląd");
  } finally { await przegladarka.close(); }
})().catch(blad => { console.error(blad); process.exitCode = 1; });
