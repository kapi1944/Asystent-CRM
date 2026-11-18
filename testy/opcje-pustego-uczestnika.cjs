"use strict";
const sprawdz = require("node:assert/strict");
const sciezka = require("node:path");
const { chromium: silnik } = require(process.env.ASYSTENT_PLAYWRIGHT || "playwright");

(async () => {
  const przegladarka = await silnik.launch({ executablePath: process.env.ASYSTENT_CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
    args: ["--disable-background-networking", "--disable-component-update", "--host-resolver-rules=MAP * ~NOTFOUND"] });
  try {
    const strona = await przegladarka.newPage({ viewport: { width: 1100, height: 900 } });
    const bledy = [];
    strona.on("pageerror", blad => bledy.push(blad.message));
    await strona.route("**/*", trasa => trasa.fulfill({ path: sciezka.join(__dirname, "formularz-opcji-pustego.html") }));
    await strona.goto("https://crm-semper.pl/cmr/wavepanel/szko_term_os_adm.php?id=1");
    await strona.evaluate(() => {
      globalThis.chrome = { storage: { local: { get: async () => ({}), set: async () => {}, remove: async () => {} } } };
      globalThis.zapisy = 0;
      document.forms[0].onsubmit = zdarzenie => { zdarzenie.preventDefault(); globalThis.zapisy++; };
    });
    await require("./style.cjs")(strona);
    for (const nazwa of ["slowniki-pesel-dane.js", "slowniki-pesel.js", "uczestnicy.js", "statusy.js", "zgloszenia.js", "dom.js", "diagnostyka.js", "dokumenty.js", "panel.js"]) {
      await strona.addScriptTag({ path: sciezka.resolve(__dirname, "..", nazwa) });
    }
    const panel = strona.locator("#asystent-crm-panel");
    const akcja = panel.locator("#uzupelnij-opcje-pustego");
    const pole = nazwa => strona.locator(`[name="params[${nazwa}]"]`);
    const uslugi = nazwa => strona.locator(`[name="params[${nazwa}][]"]`);
    const odczytaj = () => strona.evaluate(() => [...document.forms[0].elements].map(pole => pole.type === "checkbox" ? pole.checked : pole.value));
    const stanPoczatkowy = await odczytaj();
    let trescPotwierdzenia;
    let zatwierdz = false;
    strona.on("dialog", okno => {
      trescPotwierdzenia = okno.message();
      return zatwierdz ? okno.accept() : okno.dismiss();
    });
    await akcja.click();
    sprawdz.match(trescPotwierdzenia, /poprzedni@example.test/);
    sprawdz.deepEqual(await odczytaj(), stanPoczatkowy);

    zatwierdz = true;
    await akcja.click();
    sprawdz.equal(await pole("stat_ku").inputValue(), "107");
    sprawdz.equal(await pole("mail_zg").inputValue(), "test@test.pl");
    sprawdz.equal(await pole("vat_mail").inputValue(), "test@test.pl");
    sprawdz.equal(await uslugi("vat_us").inputValue(), "usługa szkoleniowa");
    sprawdz.equal(await uslugi("vat_pkwiu").inputValue(), "85.59.19.0");
    sprawdz.equal(await uslugi("vat_jed").inputValue(), "219");
    sprawdz.equal(await uslugi("vat_st").inputValue(), "211");
    sprawdz.equal(await uslugi("vat_cena").inputValue(), "6900.00");
    sprawdz.equal(await strona.locator('[name="osoba"]').isChecked(), true);
    sprawdz.equal(await strona.locator('[name="bur"]').isChecked(), false);
    sprawdz.equal(await strona.locator('[name="iist"]').isChecked(), true);
    const wpisane = await odczytaj();
    await akcja.click();
    sprawdz.deepEqual(await odczytaj(), wpisane);
    sprawdz.match(await panel.locator("#alert").textContent(), /Już zgodne/);

    await panel.locator("#pusty-email-zglaszajacego").fill("");
    await panel.locator("#pusty-email-faktury").fill("nowy@example.test");
    await akcja.click();
    sprawdz.equal(await pole("mail_zg").inputValue(), "test@test.pl");
    sprawdz.equal(await pole("vat_mail").inputValue(), "nowy@example.test");
    sprawdz.match(await panel.locator("#alert").textContent(), /Pominięto/);

    await strona.addScriptTag({ path: sciezka.join(__dirname, "biblioteki", "jquery.js") });
    await strona.addScriptTag({ path: sciezka.join(__dirname, "biblioteki", "jquery-ui.js") });
    await strona.evaluate(() => {
      const status = document.getElementById("params[stat_ku]");
      status.style.display = "none";
      status.value = "0";
      globalThis.zdarzeniaStatusu = [];
      for (const nazwa of ["input", "change"]) status.addEventListener(nazwa, () => zdarzeniaStatusu.push(nazwa));
      const opis = document.createElement("span");
      opis.id = "widok-chosen";
      status.after(opis);
      jQuery.fn.chosen = function () { return this; };
      jQuery(status).data("chosen", {}).on("chosen:updated", () => { opis.textContent = status.selectedOptions[0].text; });
      jQuery('textarea.autoc').autocomplete({ source: ["usługa szkoleniowa"] });
      const drugi = document.querySelector("#uslugi tr").cloneNode(true);
      drugi.querySelector("textarea").value = "Inna usługa";
      document.querySelector("#uslugi tbody").append(drugi);
      document.querySelector("textarea.autoc").value = "";
      document.querySelector('input[name="params[vat_pkwiu][]"]').value = "";
    });
    await strona.addScriptTag({ path: sciezka.resolve(__dirname, "..", "szablony-crm.js") });
    await akcja.click();
    sprawdz.equal(await strona.locator("#widok-chosen").textContent(), "Potwierdzony: O/D/H/F");
    sprawdz.deepEqual(await strona.evaluate(() => zdarzeniaStatusu), ["input", "change"]);
    sprawdz.equal(await uslugi("vat_us").first().inputValue(), "usługa szkoleniowa");
    sprawdz.equal(await uslugi("vat_pkwiu").first().inputValue(), "85.59.19.0");
    await uslugi("vat_st").first().selectOption("212");
    await akcja.click();
    sprawdz.equal(await uslugi("vat_st").first().inputValue(), "212");
    sprawdz.equal(await uslugi("vat_us").nth(1).inputValue(), "Inna usługa");

    await panel.locator("#pusty-email-faktury").fill("kolejny@example.test");
    await strona.evaluate(() => document.querySelector('[name="params[vat_mail]"]').addEventListener("change", zdarzenie => {
      zdarzenie.target.value = "zmiana@example.test";
    }, { once: true }));
    const przedBledem = await odczytaj();
    await akcja.click();
    sprawdz.match(await panel.locator("#alert").textContent(), /Przywrócono poprzednie wartości/);
    sprawdz.deepEqual(await odczytaj(), przedBledem);

    await strona.evaluate(() => { document.getElementById("params[stat_ku]").options[1].text = "Inny status"; });
    await akcja.click();
    sprawdz.match(await panel.locator("#alert").textContent(), /słownik CRM/);
    sprawdz.deepEqual(await odczytaj(), przedBledem);
    await strona.evaluate(() => { document.getElementById("params[stat_ku]").options[1].text = "Potwierdzony: O/D/H/F";
      document.querySelectorAll("#uslugi textarea")[1].value = "usługa szkoleniowa"; });
    await akcja.click();
    sprawdz.match(await panel.locator("#alert").textContent(), /jednoznacznego wiersza usługi/);

    sprawdz.equal(await strona.evaluate(() => globalThis.zapisy), 0);
    await strona.evaluate(() => { document.getElementById("page_name_ob").value = "klient_os_adm_all"; AsystentCRM.widokPanelu.odswiez(); });
    sprawdz.equal(await panel.locator("#opcje-pustego-uczestnika").isVisible(), false);
    sprawdz.deepEqual(bledy, []);
    console.log("OK: formularz CRM, status 107, synchronizacja Chosen, e-maile, usługi, ochrona danych i brak zapisu.");
  } finally { await przegladarka.close(); }
})().catch(blad => { console.error(blad); process.exitCode = 1; });
