"use strict";
const sprawdz = require("node:assert/strict");
const sciezka = require("node:path");
const { chromium: silnik } = require(process.env.ASYSTENT_PLAYWRIGHT || "playwright");
(async () => {
  const przegladarka = await silnik.launch({ executablePath: process.env.ASYSTENT_CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
    args: ["--disable-background-networking", "--disable-component-update", "--host-resolver-rules=MAP * ~NOTFOUND"] });
  try {
    const strona = await przegladarka.newPage();
    const bledy = [];
    strona.on("pageerror", blad => bledy.push(blad.message));
    await strona.route("**/*", trasa => trasa.fulfill({ contentType: "text/html; charset=utf-8", body: '<!doctype html><table id="osoby"><thead><tr><th>Imię</th><th>Nazwisko</th><th>Stan</th><th>Telefon</th><th>Telefon 2</th><th>E-mail</th></tr></thead><tbody></tbody></table><button id="dodaj">Dodaj</button><button id="zapisz">Zapisz</button>' }));
    await strona.goto("https://crm-semper.pl/cmr/wavepanel/");
    await strona.evaluate(() => {
      globalThis.chrome = { storage: { local: { get: async () => ({}), set: async () => {}, remove: async () => {} } } };
      globalThis.liczbaKlikniec = 0;
      globalThis.zapisy = 0;
      document.querySelector("#zapisz").onclick = () => { globalThis.zapisy++; };
      document.querySelector("#dodaj").onclick = () => {
        globalThis.liczbaKlikniec++;
        setTimeout(() => {
          const wiersz = document.querySelector("tbody").insertRow();
          for (let indeks = 0; indeks < 6; indeks++) wiersz.insertCell().append(document.createElement("input"));
        }, 35);
      };
    });
    await require("./style.cjs")(strona);
    for (const nazwa of ["slowniki-pesel-dane.js", "slowniki-pesel.js", "uczestnicy.js", "statusy.js", "zgloszenia.js", "dom.js", "diagnostyka.js", "dokumenty.js", "panel.js"]) await strona.addScriptTag({ path: sciezka.resolve(__dirname, "..", nazwa) });
    const panel = strona.locator("#asystent-crm-panel");
    sprawdz.equal(await panel.locator("#akcje-uczestnikow").isVisible(), false);
    await panel.locator("#ustawienia-uczestnikow > summary").click();
    await panel.locator("#tabela").selectOption("0");
    await strona.evaluate(() => {
      for (const osoba of [["Jan", "Kowalski"], ["Anna", "Nowak"]]) {
        const wiersz = document.querySelector("#osoby tbody").insertRow();
        for (let indeks = 0; indeks < 6; indeks++) {
          const pole = document.createElement("input");
          pole.value = osoba[indeks] || "";
          wiersz.insertCell().append(pole);
        }
      }
    });
    await panel.locator("#faktyczna").fill("Kowalski Jan\nNowak Anna\nWiśniewski Piotr\nKaczmarek Maria");
    await panel.locator("#analizuj-liste").click();
    const stany = await panel.locator("#podglad-importu tr td:nth-child(6)").allTextContents();
    sprawdz.deepEqual(stany, ["= Już w CRM", "= Już w CRM", "✓ Gotowy", "✓ Gotowy"]);
    await panel.getByText("Ustawienia dodawania uczestników", { exact: true }).click();
    await panel.locator("#odczytaj-dodaj").click();
    await panel.locator("#przycisk-dodaj").selectOption("0");
    await panel.locator("#porownaj").click();
    const tabelaPodgladu = panel.locator("#podglad-importu table");
    sprawdz.deepEqual(await tabelaPodgladu.locator("th").allTextContents(), ["LP", "⇄", "Imię", "Nazwisko", "E-mail", "Status", "Akcje"]);
    sprawdz.equal(await tabelaPodgladu.locator("td:nth-child(2) button").count(), 4);
    sprawdz.equal(await tabelaPodgladu.locator("td:nth-child(7) button.zamiana-nazwy").count(), 0);
    const pierwszy = tabelaPodgladu.locator("tr").nth(1);
    const drugi = tabelaPodgladu.locator("tr").nth(2);
    const stanDrugiego = await drugi.textContent();
    const zamiana = pierwszy.getByRole("button", { name: "Zamień imię i nazwisko uczestnika", exact: true });
    sprawdz.equal(await zamiana.getAttribute("title"), "Zamień imię i nazwisko");
    sprawdz.ok((await panel.locator("#wynik").textContent()).length > 0);
    await zamiana.click();
    sprawdz.equal(await pierwszy.getByLabel("Imię — rekord 1", { exact: true }).inputValue(), "Kowalski");
    sprawdz.equal(await pierwszy.getByLabel("Nazwisko — rekord 1", { exact: true }).inputValue(), "Jan");
    sprawdz.equal(await pierwszy.getByLabel("E-mail — rekord 1", { exact: true }).inputValue(), "");
    sprawdz.equal(await drugi.textContent(), stanDrugiego);
    sprawdz.equal(await panel.locator("#wynik").textContent(), "");
    sprawdz.equal(await panel.locator("#dodaj-brakujacych").isVisible(), false);
    sprawdz.match(await pierwszy.locator("td").nth(5).textContent(), /Już w CRM/);
    await zamiana.click();
    sprawdz.equal(await pierwszy.getByLabel("Imię — rekord 1", { exact: true }).inputValue(), "Jan");
    sprawdz.equal(await pierwszy.getByLabel("Nazwisko — rekord 1", { exact: true }).inputValue(), "Kowalski");
    await panel.locator("#porownaj").click();
    await panel.locator("#dodaj-brakujacych").click();
    await strona.waitForFunction(() => document.querySelector("#asystent-crm-panel").shadowRoot.querySelector("#postep-importu").textContent.startsWith("Dodano 2"));
    sprawdz.equal(await strona.evaluate(() => globalThis.liczbaKlikniec), 2);
    sprawdz.deepEqual(await strona.locator("#osoby tbody tr").evaluateAll(wiersze => wiersze.map(wiersz => [...wiersz.querySelectorAll("input")].slice(0, 2).map(pole => pole.value))),
      [["Jan", "Kowalski"], ["Anna", "Nowak"], ["Piotr", "Wiśniewski"], ["Maria", "Kaczmarek"]]);
    await strona.evaluate(() => { document.querySelector("#osoby tbody").replaceChildren(); globalThis.liczbaKlikniec = 0; });
    await panel.locator("#kolejnosc").selectOption("nazwisko-imie");
    await panel.locator("#faktyczna").fill("Kowalski\tJan\tjan@example.pl\nNowak Anna\nZieliński Piotr");
    await panel.locator("#analizuj-liste").click();
    await panel.locator("#odczytaj-dodaj").click();
    await panel.locator("#przycisk-dodaj").selectOption("0");
    await panel.locator("#dodaj-hurtowo").click();
    await strona.waitForFunction(() => document.querySelector("#asystent-crm-panel").shadowRoot.querySelector("#postep-importu").textContent.startsWith("Dodano 3"));
    const wartosci = () => strona.locator("#osoby tbody tr").evaluateAll(wiersze => wiersze.map(wiersz => [...wiersz.querySelectorAll("input")].map(pole => pole.value)));
    sprawdz.deepEqual(await wartosci(), [["Jan", "Kowalski", "pracownik", "111111111", "111111111", "jan@example.pl"], ["Anna", "Nowak", "pracownik", "111111111", "111111111", "test@test.pl"], ["Piotr", "Zieliński", "pracownik", "111111111", "111111111", "test@test.pl"]]);
    await panel.locator("#dodaj-hurtowo").click();
    sprawdz.equal(await strona.evaluate(() => globalThis.liczbaKlikniec), 3);
    await panel.locator("#faktyczna").fill("Marek Adam\nJan Kowalskii\nKowalski Janek");
    await panel.locator("#kolejnosc").selectOption("auto");
    await panel.locator("#analizuj-liste").click();
    await panel.locator("#dodaj-hurtowo").click();
    sprawdz.equal(await strona.evaluate(() => globalThis.liczbaKlikniec), 3);
    const wierszePodgladu = panel.locator("#podglad-importu tr");
    await wierszePodgladu.nth(1).getByRole("button", { name: "Zamień imię i nazwisko uczestnika", exact: true }).click();
    sprawdz.equal(await wierszePodgladu.nth(1).getByLabel("Imię — rekord 1", { exact: true }).inputValue(), "Adam");
    await panel.locator("#zamien-wszystkie").click();
    sprawdz.equal(await wierszePodgladu.nth(1).getByLabel("Imię — rekord 1", { exact: true }).inputValue(), "Marek");
    await wierszePodgladu.nth(2).getByRole("button", { name: "To ta sama osoba" }).click();
    sprawdz.match(await wierszePodgladu.nth(2).textContent(), /Już w CRM/);
    await wierszePodgladu.nth(3).getByRole("button", { name: "Pomiń" }).click();
    await panel.locator("#faktyczna").fill("Tomasz Testowy\nEwa Druga");
    await panel.locator("#analizuj-liste").click();
    await panel.locator("#dodaj-hurtowo").click();
    await panel.locator("#anuluj-import").click();
    await strona.waitForFunction(() => document.querySelector("#asystent-crm-panel").shadowRoot.querySelector("#anuluj-import").hidden);
    await panel.locator("#dodaj-hurtowo").click();
    await strona.waitForFunction(() => {
      const cien = document.querySelector("#asystent-crm-panel").shadowRoot;
      return document.querySelectorAll("#osoby tbody tr").length === 5 && cien.querySelector("#anuluj-import").hidden && cien.querySelector("#postep-importu").textContent.startsWith("Dodano ");
    });
    sprawdz.equal((await wartosci()).length, 5);
    const timeout = await strona.evaluate(async () => {
      document.querySelector("#dodaj").onclick = () => {};
      try { await AsystentCRM.dodajWierszImportu(document.querySelector("#osoby"), document.querySelector("#dodaj"), () => false, 40); }
      catch (blad) { return blad.message; }
    });
    sprawdz.match(timeout, /Timeout/);
    const blokada = await strona.evaluate(() => {
      const osoba = { firstName: "Marek", lastName: "Adam", kolejnoscPotwierdzona: true, orientacja: "AMBIGUOUS" };
      try { AsystentCRM.przygotujWierszImportu(null, 0, 1, osoba, {}, []); }
      catch (blad) { return blad.message; }
    });
    sprawdz.match(blokada, /rozstrzygnij kolejność/);
    await panel.locator("#kolejnosc").selectOption("imie-nazwisko");
    await panel.locator("#faktyczna").fill("Anna Maria\tKamińska-Kołacz\tanna@example.pl\nKatarzyna\tAdamczyk\nkłopot");
    await panel.locator("#analizuj-liste").click();
    sprawdz.equal(await tabelaPodgladu.locator("td:nth-child(2) button").count(), 2);
    sprawdz.equal(await tabelaPodgladu.locator("input.edycja-uczestnika").count(), 6, "trzy pola każdego rekordu są edytowalne inline");
    sprawdz.equal(await tabelaPodgladu.locator("details summary").count(), 0, "edycja bez przycisków Popraw");
    const stanDrugiejOsoby = await drugi.textContent();
    await zamiana.click();
    sprawdz.equal(await pierwszy.getByLabel("Imię — rekord 1", { exact: true }).inputValue(), "Kamińska-Kołacz");
    sprawdz.equal(await pierwszy.getByLabel("Nazwisko — rekord 1", { exact: true }).inputValue(), "Anna Maria");
    sprawdz.equal(await pierwszy.getByLabel("E-mail — rekord 1", { exact: true }).inputValue(), "anna@example.pl");
    sprawdz.equal(await drugi.textContent(), stanDrugiejOsoby);
    await zamiana.click();
    sprawdz.equal(await pierwszy.getByLabel("Imię — rekord 1", { exact: true }).inputValue(), "Anna Maria");
    sprawdz.equal(await pierwszy.getByLabel("Nazwisko — rekord 1", { exact: true }).inputValue(), "Kamińska-Kołacz");
    const imie = pierwszy.getByLabel("Imię — rekord 1", { exact: true });
    const nazwisko = pierwszy.getByLabel("Nazwisko — rekord 1", { exact: true });
    const email = pierwszy.getByLabel("E-mail — rekord 1", { exact: true });
    await panel.locator("#porownaj").click();
    await imie.click();
    await imie.fill("Ewa Maria");
    await imie.press("Enter");
    sprawdz.equal(await imie.inputValue(), "Ewa Maria");
    sprawdz.equal(await panel.locator("#wynik").textContent(), "");
    sprawdz.match(await pierwszy.locator("td").nth(5).textContent(), /Gotowy/);
    await nazwisko.fill("Nowak-Kołacz");
    await email.click();
    await strona.waitForTimeout(30);
    sprawdz.equal(await nazwisko.inputValue(), "Nowak-Kołacz");
    sprawdz.equal(await email.evaluate(pole => pole.getRootNode().activeElement === pole), true, "blur zachowuje fokus kolejnego pola");
    await email.fill("bledny-email");
    await email.press("Enter");
    sprawdz.match(await pierwszy.locator("td").nth(5).textContent(), /Sprawdź/);
    await email.fill("ewa@example.pl");
    await panel.locator("#faktyczna").click();
    await strona.waitForTimeout(30);
    sprawdz.match(await pierwszy.locator("td").nth(5).textContent(), /Gotowy/);
    await imie.fill("Joanna Maria");
    await zamiana.click();
    sprawdz.equal(await imie.inputValue(), "Nowak-Kołacz", "kliknięcie zamiany zatwierdza bieżącą edycję");
    sprawdz.equal(await nazwisko.inputValue(), "Joanna Maria");
    sprawdz.equal(await email.inputValue(), "ewa@example.pl");
    sprawdz.equal(await drugi.textContent(), stanDrugiejOsoby);
    await zamiana.click();
    sprawdz.equal(await imie.inputValue(), "Joanna Maria");
    sprawdz.equal(await nazwisko.inputValue(), "Nowak-Kołacz");
    sprawdz.equal(await panel.locator("#faktyczna").inputValue(), "Anna Maria\tKamińska-Kołacz\tanna@example.pl\nKatarzyna\tAdamczyk\nkłopot");
    const poprawka = tabelaPodgladu.getByLabel("Popraw rekord 3", { exact: true });
    sprawdz.equal(await poprawka.evaluate(pole => pole.closest("td").cellIndex), 6);
    await poprawka.fill("Piotr Testowy");
    await tabelaPodgladu.getByRole("button", { name: "Sprawdź poprawkę", exact: true }).click();
    sprawdz.equal(await tabelaPodgladu.locator("td:nth-child(2) button").count(), 3);
    sprawdz.equal(await tabelaPodgladu.getByLabel("Imię — rekord 3", { exact: true }).inputValue(), "Piotr");
    sprawdz.equal(await strona.evaluate(() => globalThis.zapisy), 0);
    sprawdz.deepEqual(bledy, []);
    console.log("OK: pola CRM, e-mail, ponowienie, AUTO, fuzzy, swap, anulowanie, timeout, brak zapisu.");
  } finally { await przegladarka.close(); }
})().catch(blad => { console.error(blad); process.exitCode = 1; });

