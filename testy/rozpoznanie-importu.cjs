"use strict";
const sprawdz = require("node:assert/strict");
const sciezka = require("node:path");
const { chromium: silnik } = require(process.env.ASYSTENT_PLAYWRIGHT || "playwright");

(async () => {
  const przegladarka = await silnik.launch({ executablePath: process.env.ASYSTENT_CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
    args: ["--disable-background-networking", "--disable-component-update", "--host-resolver-rules=MAP * ~NOTFOUND"] });
  try {
    const strona = await przegladarka.newPage();
    const bledy = []; strona.on("pageerror", blad => bledy.push(blad.message));
    await strona.route("**/*", trasa => trasa.fulfill({ contentType: "text/html; charset=utf-8", body: `<!doctype html>
      <table><tr><td>Inna tabela 1</td></tr></table><table><tr><td>Inna tabela 2</td></tr></table><table><tr><td>Inna tabela 3</td></tr></table>
      <button id="obcy">Dodaj</button><form id="forma"><table id="tab_zak"><thead>
      <tr><th>Lp.</th><th>* Imię:</th><th>* Nazwisko:</th><th>* Stanowisko:</th><th>* Kierownik:</th><th>* Telefon 1:</th><th>Telefon 2:</th><th>* E-mail:</th><th colspan="2">Wiersze:</th></tr>
      <tr><td></td>${Array.from({ length: 7 }, (_, indeks) => `<td><a href="#" id="cop${indeks + 1}">Kopiuj</a></td>`).join("")}<td colspan="2">Import z pliku</td></tr></thead><tbody>
      <tr><td>1</td><td><input name="params[imie][]"></td><td><input name="params[nazwisko][]"></td>
      <td><input name="params[sta][]"></td><td><input type="checkbox" name="params[kie][]"></td>
      <td><input name="params[tel1][]"></td><td><input name="params[tel2][]"></td><td><input name="params[mail][]"></td>
      <td><a href="#" class="add" title="Dodaj wiersz">Dodaj</a></td><td></td></tr></tbody></table><button type="submit">Zapisz</button></form>` }));
    await strona.goto("https://crm-semper.pl/cmr/wavepanel/klient_os_adm_all.php");
    await strona.evaluate(() => {
      globalThis.chrome = { storage: { local: { get: async () => ({}), set: async () => {}, remove: async () => {} } } };
      globalThis.klikniecia = 0; globalThis.zapisy = 0;
      globalThis.eventyPol = [];
      for (const rodzaj of ["input", "change", "blur"]) document.querySelector("#tab_zak").addEventListener(rodzaj, zdarzenie => globalThis.eventyPol.push(zdarzenie.type), true);
      document.querySelector("form").onsubmit = zdarzenie => { zdarzenie.preventDefault(); globalThis.zapisy++; };
      document.addEventListener("click", zdarzenie => {
        const przycisk = zdarzenie.target.closest("a.add");
        if (!przycisk) return;
        zdarzenie.preventDefault(); globalThis.klikniecia++;
        const wiersz = przycisk.closest("tr"); const nowy = wiersz.cloneNode(true);
        nowy.querySelectorAll("input").forEach(pole => { pole.value = ""; pole.checked = false; });
        przycisk.hidden = true; wiersz.after(nowy);
      });
    });
    await require("./style.cjs")(strona);
    for (const nazwa of ["slowniki-pesel-dane.js", "slowniki-pesel.js", "uczestnicy.js", "statusy.js", "zgloszenia.js", "dom.js", "diagnostyka.js", "dokumenty.js", "panel.js"]) await strona.addScriptTag({ path: sciezka.resolve(__dirname, "..", nazwa) });
    const panel = strona.locator("#asystent-crm-panel");
    await strona.waitForFunction(() => document.querySelector("#asystent-crm-panel").shadowRoot.querySelector("#tabela").value === "3");
    sprawdz.equal(await panel.locator("#nazwa").inputValue(), "1");
    sprawdz.equal(await panel.locator("#nazwisko").inputValue(), "2");
    sprawdz.equal(await panel.locator("#przycisk-dodaj").inputValue(), "0");
    sprawdz.equal(await strona.evaluate(() => globalThis.klikniecia), 0);

    await panel.locator("#kolejnosc").selectOption("nazwisko-imie");
    await panel.locator("#faktyczna").fill("Adamczyk Katarzyna; Wójcicki Arkadiusz; Maślany Sylwia; Balon Anna,; Kamińska- Kołacz Izabela,; Sarnik Piotr;");
    await panel.locator("#analizuj-liste").click();
    sprawdz.ok(!(await panel.locator("#podglad-importu").textContent()).includes("Import wymaga wybranej tabeli"));
    sprawdz.equal(await panel.locator('#podglad-importu [data-status-kod="CRM_FORM_RECOGNIZED"]').getAttribute("data-status-typ"), "SUCCESS");
    sprawdz.deepEqual(await panel.locator("#podglad-importu tr td:nth-child(6)").allTextContents(), Array(6).fill("✓ Gotowy"));
    sprawdz.deepEqual(await panel.locator("#podglad-importu tr td:first-child").allTextContents(), ["1", "2", "3", "4", "5", "6"]);
    await panel.locator("#dodaj-hurtowo").click();
    await strona.waitForFunction(() => document.querySelector("#asystent-crm-panel").shadowRoot.querySelector("#postep-importu").textContent.startsWith("Dodano 6"));
    const wartosci = await strona.locator("#tab_zak tbody tr").evaluateAll(wiersze => wiersze.map(wiersz => [
      wiersz.querySelector('[name="params[imie][]"]').value, wiersz.querySelector('[name="params[nazwisko][]"]').value]));
    sprawdz.deepEqual(wartosci, [["Katarzyna", "Adamczyk"], ["Arkadiusz", "Wójcicki"], ["Sylwia", "Maślany"], ["Anna", "Balon"], ["Izabela", "Kamińska-Kołacz"], ["Piotr", "Sarnik"]]);
    sprawdz.deepEqual(await strona.evaluate(() => globalThis.eventyPol), []);

    await strona.evaluate(() => {
      const przycisk = document.createElement("button"); przycisk.type = "button"; przycisk.textContent = "Dodaj"; przycisk.id = "drugi-dodaj";
      document.querySelector("form").append(przycisk);
    });
    await strona.waitForFunction(() => document.querySelector("#asystent-crm-panel").shadowRoot.querySelector("#przycisk-dodaj").value === "");
    sprawdz.equal(await strona.evaluate(() => AsystentCRM.rozpoznajPrzyciskDodaj(document.querySelector("#tab_zak"))), null);
    await strona.evaluate(() => document.querySelector("#drugi-dodaj").remove());
    await strona.waitForFunction(() => document.querySelector("#asystent-crm-panel").shadowRoot.querySelector("#przycisk-dodaj").value === "0");

    await strona.evaluate(() => {
      const tabela = document.querySelector("#tab_zak").cloneNode(true); tabela.id = "druga-tabela"; document.querySelector("form").append(tabela);
    });
    await strona.waitForFunction(() => document.querySelector("#asystent-crm-panel").shadowRoot.querySelector("#tabela").value === "");
    sprawdz.equal(await strona.evaluate(() => AsystentCRM.rozpoznajTabeleDodajWielu()), null);
    await strona.evaluate(() => document.querySelector("#druga-tabela").remove());
    await strona.waitForFunction(() => document.querySelector("#asystent-crm-panel").shadowRoot.querySelector("#tabela").value === "3");

    await strona.evaluate(() => document.querySelector("#tab_zak thead tr th:nth-child(2)").textContent = "Inna kolumna");
    await strona.waitForFunction(() => document.querySelector("#asystent-crm-panel").shadowRoot.querySelector("#tabela").value === "");
    sprawdz.equal(await strona.evaluate(() => AsystentCRM.rozpoznajTabeleDodajWielu()), null);
    sprawdz.equal(await strona.evaluate(() => {
      document.querySelectorAll("a.add").forEach(przycisk => { przycisk.hidden = true; });
      const przycisk = document.createElement("button"); przycisk.type = "submit"; przycisk.textContent = "Dodaj";
      document.querySelector("form").append(przycisk);
      return AsystentCRM.rozpoznajPrzyciskDodaj(document.querySelector("#tab_zak"));
    }), null);
    sprawdz.equal(await strona.evaluate(() => globalThis.klikniecia), 5);
    sprawdz.equal(await strona.evaluate(() => globalThis.zapisy), 0);
    sprawdz.deepEqual(bledy, []);
    await strona.evaluate(() => {
      document.querySelector("#tab_zak thead tr th:nth-child(2)").textContent = "Imię";
      document.querySelectorAll('button[type="submit"]').forEach(przycisk => przycisk.remove());
      document.querySelectorAll("a.add").forEach((przycisk, indeks, przyciski) => { przycisk.hidden = indeks !== przyciski.length - 1; });
      history.replaceState(null, "", "/cmr/wavepanel/inny-formularz.php");
    });
    await strona.waitForFunction(() => document.querySelector("#asystent-crm-panel").shadowRoot.querySelector("#tabela").value === "3");
    sprawdz.equal(await panel.locator("#nazwa").inputValue(), "1");
    sprawdz.equal(await panel.locator("#nazwisko").inputValue(), "2");
    sprawdz.equal(await panel.locator("#przycisk-dodaj").inputValue(), "0");
    sprawdz.equal(await strona.evaluate(() => {
      document.querySelectorAll("#tab_zak input").forEach(pole => pole.remove());
      return AsystentCRM.rozpoznajTabeleDodajWielu();
    }), null);
    sprawdz.equal(await strona.evaluate(() => globalThis.klikniecia), 5);
    console.log("OK: tabela 4, rzeczywisty układ dwóch wierszy thead i colspan Wiersze, kolumny, przycisk tego samego formularza, import sześciu osób bez mapowania i eventów pól, 0/2 tabele i 2 przyciski blokują AUTO, brak zapisu.");
  } finally { await przegladarka.close(); }
})().catch(blad => { console.error(blad); process.exitCode = 1; });
