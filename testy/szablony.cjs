"use strict";
const sprawdz = require("node:assert/strict");
const sciezka = require("node:path");
const { chromium: silnik } = require(process.env.ASYSTENT_PLAYWRIGHT || "playwright");
const katalog = sciezka.resolve(__dirname, "..");
const dokument = `<!doctype html><html lang="pl"><meta charset="utf-8"><title>Szablony CRM</title>
<form id="forma"><input type="hidden" name="params[id]" value="1"><input type="hidden" name="params[iid]" value=""><input type="hidden" name="params[opc]" value="add">
<select name="params[szab1]" id="lista"><option value="0">Brak</option><option value="7">semper</option><option value="12">iist</option></select>
<select name="params[szab2]" id="dyplom"><option value="0">Brak</option><option value="13">semper</option><option value="14">iist</option></select></form></html>`;
(async () => {
  const przegladarka = await silnik.launch({ executablePath: process.env.ASYSTENT_CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
    args: ["--disable-background-networking", "--disable-component-update", "--host-resolver-rules=MAP * ~NOTFOUND"] });
  try {
    const kontekst = await przegladarka.newContext();
    await kontekst.route("**/*", trasa => trasa.fulfill({ status: 200, contentType: "text/html", body: dokument }));
    const strona = await kontekst.newPage();
    const bledy = [];
    strona.on("pageerror", blad => bledy.push(blad.message));
    await strona.addInitScript(() => {
      const zapis = JSON.parse(localStorage.getItem("pamiec") || "{}");
      globalThis.chrome = { storage: { local: {
        get: async klucze => Object.fromEntries(klucze.map(klucz => [klucz, zapis[klucz]])),
        set: async dane => { Object.assign(zapis, dane); localStorage.setItem("pamiec", JSON.stringify(zapis)); }
      } } };
    });
    async function przygotuj() {
      await strona.goto("https://crm-semper.pl/cmr/wavepanel/test");
      await strona.addScriptTag({ path: sciezka.join(__dirname, "biblioteki/jquery.js") });
      await strona.evaluate(() => {
        globalThis.liczbaAktualizacji = 0;
        globalThis.liczbaZmian = 0;
        // Atrapa API Chosen; rzeczywisty widget jest sprawdzany osobno w CRM.
        jQuery("select").each(function () {
          jQuery(this).data("chosen", {}).on("chosen:updated", () => liczbaAktualizacji++);
        });
        document.addEventListener("change", zdarzenie => { if (zdarzenie.target.tagName === "SELECT") liczbaZmian++; });
      });
      await strona.addScriptTag({ path: sciezka.join(katalog, "szablony-crm.js") });
    }
    async function przelacz(wlaczone) {
      await strona.evaluate(wartosc => document.dispatchEvent(new CustomEvent("asystent-crm-szablony-semper", { detail: wartosc })), wlaczone);
    }
    async function wartosci() { return strona.locator("form select").evaluateAll(pola => pola.map(pole => pole.value)); }
    await przygotuj();
    await przelacz(true);
    sprawdz.deepEqual(await wartosci(), ["7", "13"]);
    sprawdz.equal(await strona.evaluate(() => liczbaAktualizacji), 2);
    sprawdz.equal(await strona.evaluate(() => liczbaZmian), 2);
    await strona.locator("#lista").selectOption("12");
    await strona.locator("#dyplom").selectOption("14");
    await strona.evaluate(() => {
      document.body.append(document.createElement("div"));
      const formularz = document.getElementById("forma");
      const kopia = formularz.cloneNode(true);
      kopia.querySelector("#lista").value = "12";
      kopia.querySelector("#dyplom").value = "14";
      formularz.replaceWith(kopia);
      jQuery("form select").data("chosen", {});
    });
    await strona.addScriptTag({ path: sciezka.join(katalog, "szablony-crm.js") });
    await przelacz(true);
    await strona.locator("#lista").focus();
    await strona.locator("#dyplom").focus();
    sprawdz.deepEqual(await wartosci(), ["12", "14"]);
    sprawdz.equal(await strona.evaluate(() => liczbaAktualizacji), 2);
    console.log("OK: ON, zdarzenia Chosen, obie ręczne zmiany, MutationObserver, wymiana formularza i ponowna inicjalizacja");
    await przygotuj();
    await przelacz(false);
    await przelacz(true);
    sprawdz.deepEqual(await wartosci(), ["0", "0"]);
    console.log("OK: OFF i brak późnego nadpisania bieżącego formularza po ON");
    await przygotuj();
    await strona.locator('[name="params[opc]"]').evaluate(pole => { pole.value = "edit"; });
    await strona.locator('[name="params[iid]"]').evaluate(pole => { pole.value = "42"; });
    await przelacz(true);
    sprawdz.deepEqual(await wartosci(), ["0", "0"]);
    console.log("OK: istniejący termin pozostaje bez zmian");
    await przygotuj();
    await strona.locator("#lista").selectOption("12");
    await przelacz(true);
    sprawdz.deepEqual(await wartosci(), ["12", "13"]);
    await przygotuj();
    await strona.evaluate(() => { jQuery("#dyplom").val("14").trigger("change"); jQuery("#dyplom").val("0").trigger("change"); });
    await przelacz(true);
    sprawdz.deepEqual(await wartosci(), ["7", "0"]);
    console.log("OK: wcześniejsza prawidłowa wartość i ręczny wybór Brak przez jQuery wygrywają");
    await przygotuj();
    await strona.evaluate(() => jQuery("#dyplom").removeData("chosen"));
    await przelacz(true);
    sprawdz.deepEqual(await wartosci(), ["0", "0"]);
    await strona.evaluate(() => { jQuery("#dyplom").data("chosen", {}); document.body.append(document.createElement("div")); });
    await strona.waitForFunction(() => document.getElementById("dyplom").value === "13");
    sprawdz.deepEqual(await wartosci(), ["7", "13"]);
    console.log("OK: oczekiwanie na gotowość obu widgetów");
    await przygotuj();
    await require("./style.cjs")(strona);
    for (const nazwa of ["slowniki-pesel-dane.js", "slowniki-pesel.js", "uczestnicy.js", "statusy.js", "zgloszenia.js", "dom.js", "diagnostyka.js", "dokumenty.js", "panel.js"]) await strona.addScriptTag({ path: sciezka.join(katalog, nazwa) });
    await strona.waitForFunction(() => document.getElementById("dyplom").value === "13");
    const panel = strona.locator("#asystent-crm-panel");
    await panel.locator("#narzedzia-diagnostyczne > summary").click();
    await panel.locator("summary").filter({ hasText: "Historia i ustawienia" }).click();
    sprawdz.equal(await panel.locator("#szablony-semper").inputValue(), "on");
    await panel.locator("#szablony-semper").selectOption("off");
    await strona.waitForFunction(() => JSON.parse(localStorage.getItem("pamiec")).asystentUstawienia.domyslneSzablonySemper === false);
    await przygotuj();
    await require("./style.cjs")(strona);
    for (const nazwa of ["slowniki-pesel-dane.js", "slowniki-pesel.js", "uczestnicy.js", "statusy.js", "zgloszenia.js", "dom.js", "diagnostyka.js", "dokumenty.js", "panel.js"]) await strona.addScriptTag({ path: sciezka.join(katalog, nazwa) });
    await panel.locator("#narzedzia-diagnostyczne > summary").click();
    await panel.locator("summary").filter({ hasText: "Historia i ustawienia" }).click();
    sprawdz.equal(await panel.locator("#szablony-semper").inputValue(), "off");
    sprawdz.deepEqual(await wartosci(), ["0", "0"]);
    await panel.locator("#szablony-semper").selectOption("on");
    await strona.waitForFunction(() => JSON.parse(localStorage.getItem("pamiec")).asystentUstawienia.domyslneSzablonySemper === true);
    sprawdz.deepEqual(bledy, []);
    console.log("OK: panel, domyślne ON, zapis OFF/ON i odczyt OFF po przeładowaniu w istniejącym storage");
  } finally { await przegladarka.close(); }
})().catch(blad => { console.error(blad); process.exitCode = 1; });
