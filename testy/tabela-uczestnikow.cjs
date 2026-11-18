"use strict";
// Wyłącznie lokalny dokument syntetyczny; bez połączenia z CRM.
const sprawdz = require("node:assert/strict");
const sciezka = require("node:path");
const { chromium: silnik } = require(process.env.ASYSTENT_PLAYWRIGHT || "playwright");
const katalog = sciezka.resolve(__dirname, "..");
(async () => {
  const przegladarka = await silnik.launch({ executablePath: process.env.ASYSTENT_CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
    args: ["--disable-background-networking", "--disable-component-update", "--host-resolver-rules=MAP * ~NOTFOUND"] });
  try {
    const strona = await przegladarka.newPage({ viewport: { width: 1280, height: 1000 } });
    const bledy = [];
    strona.on("pageerror", blad => bledy.push(blad.message));
    await strona.route("**/*", trasa => trasa.fulfill({ contentType: "text/html; charset=utf-8", body: '<!doctype html><html lang="pl"><table><tr><th>Imię</th><th>Nazwisko</th></tr><tr><td>Anna</td><td>Nowak</td></tr></table><input id="pole-crm" value="Bez zmian"></html>' }));
    await strona.goto("https://crm-semper.pl/cmr/wavepanel/");
    await strona.evaluate(() => { globalThis.chrome = { storage: { local: { get: async () => ({}), set: async () => {}, remove: async () => {} } } }; });
    await require("./style.cjs")(strona);
    for (const nazwa of ["slowniki-pesel-dane.js", "slowniki-pesel.js", "uczestnicy.js", "statusy.js", "zgloszenia.js", "dom.js", "diagnostyka.js", "dokumenty.js", "panel.js"]) await strona.addScriptTag({ path: sciezka.join(katalog, nazwa) });
    const panel = strona.locator("#asystent-crm-panel");
    // Geometrię tabeli mierzymy w stałej skali, niezależnie od domyślnego powiększenia panelu.
    await panel.locator("#skala-domyslna").click();
    await panel.locator("#ustawienia-uczestnikow > summary").click();
    await panel.locator("#tabela").selectOption("0");
    await panel.locator("#kolejnosc").selectOption("imie-nazwisko");
    const lista = ["Anna\tNowak", "Agata\tBinkowska", "Beata\tDombrowska-Grut-Wieloczłonowa-Z-Długim-Nazwiskiem\tbeata.bardzo.dlugi.adres.poczty@przykladowa-domena.example.pl", "Agata\tBinkowska",
      ...Array.from({ length: 23 }, (_, indeks) => `Jan\tTestowy${String.fromCharCode(65 + indeks)}`)].join("\n");
    await panel.locator("#faktyczna").fill(lista);
    await panel.locator("#analizuj-liste").click();
    const tabela = panel.locator("#podglad-importu table");
    const pokazPoczatek = () => tabela.evaluate(wezel => {
      const tresc = wezel.getRootNode().querySelector(".tresc");
      tresc.scrollTop += wezel.getBoundingClientRect().top - tresc.getBoundingClientRect().top;
    });
    const ustawSzerokosc = szerokosc => panel.evaluate((wezel, szerokosc) => {
      let styl = wezel.shadowRoot.getElementById("szerokosc-testowa");
      if (!styl) { styl = document.createElement("style"); styl.id = "szerokosc-testowa"; wezel.shadowRoot.append(styl); }
      styl.textContent = `:host { width: ${szerokosc}px !important; }`;
    }, szerokosc);
    for (const szerokosc of [320, 360, 400, 500, 650, 800]) {
      await ustawSzerokosc(szerokosc);
      await pokazPoczatek();
      sprawdz.equal(await tabela.locator("tbody tr").count(), 27);
      const geometria = await panel.evaluate(wezel => {
        const cien = wezel.shadowRoot;
        const przewijanie = cien.querySelector(".przewijanie-tabeli");
        return { panel: cien.querySelector(".tresc").scrollWidth <= cien.querySelector(".tresc").clientWidth,
          tabela: przewijanie.scrollWidth <= przewijanie.clientWidth,
          uklad: getComputedStyle(przewijanie.querySelector("tbody tr")).display,
          wysokosc: przewijanie.querySelector("tbody tr").getBoundingClientRect().height,
          statusy: [...cien.querySelectorAll(".asystent-status-badge")].every(znacznik => {
            const styl = getComputedStyle(znacznik);
            return styl.whiteSpace === "nowrap" && styl.overflowWrap === "normal" && znacznik.scrollWidth <= znacznik.clientWidth + 1;
          }) };
      });
      sprawdz.ok(geometria.panel && geometria.tabela && geometria.statusy, JSON.stringify({ szerokosc, ...geometria }));
      sprawdz.equal(geometria.uklad, szerokosc === 800 ? "table-row" : "grid", JSON.stringify({ szerokosc, ...geometria, szerokoscRzeczywista: await panel.evaluate(wezel => [wezel.getBoundingClientRect().width, wezel.shadowRoot.querySelector('.przewijanie-tabeli').clientWidth]) }));
      if (szerokosc === 800) sprawdz.ok(await tabela.locator("tbody tr").evaluateAll(wiersze => wiersze.every(wiersz => wiersz.getBoundingClientRect().height >= 36 && wiersz.getBoundingClientRect().height <= 44)), "Każdy zwykły wiersz ma 36–44 px, także dwucyfrowe LP: " + JSON.stringify(await tabela.locator("tbody tr").evaluateAll(wiersze => wiersze.map(wiersz => wiersz.getBoundingClientRect().height))));
      await panel.screenshot({ path: sciezka.join(__dirname, `tabela-po-${szerokosc}.png`) });
    }
    // Izolowany test prezentacji wszystkich stanów; reguły oceny badają testy importu.
    await strona.evaluate(() => {
      const asystent = globalThis.AsystentCRM;
      globalThis.ocenImportPrzedTestem = asystent.ocenImport;
      asystent.ocenImport = (...argumenty) => ocenImportPrzedTestem(...argumenty).map((ocena, indeks) => ({ ...ocena,
        stan: ["gotowy", "istnieje", "kolejnosc", "mozliwy", "duplikat", "pomin", "bledny"][indeks % 7], kandydaci: [] }));
    });
    await panel.locator("#analizuj-liste").click();
    for (const szerokosc of [320, 360, 400, 500, 650, 800]) {
      await ustawSzerokosc(szerokosc);
      sprawdz.deepEqual(await tabela.locator(".asystent-status-badge").allTextContents().then(etykiety => etykiety.slice(0, 7)),
        ["✓ Gotowy", "= Już w CRM", "! Kolejność", "≈ Podobny", "× Duplikat", "Pominięty", "! Sprawdź"]);
      sprawdz.equal(await tabela.locator(".asystent-status-badge").evaluateAll(znaczniki => znaczniki.every(znacznik =>
        getComputedStyle(znacznik).whiteSpace === "nowrap" && znacznik.title === znacznik.getAttribute("aria-label") && znacznik.title.endsWith("."))), true);
      sprawdz.equal(await panel.locator(".przewijanie-tabeli").evaluate(wezel => wezel.scrollWidth <= wezel.clientWidth), true);
      if ([360, 800].includes(szerokosc)) {
        await pokazPoczatek();
        await panel.screenshot({ path: sciezka.join(__dirname, `tabela-statusy-${szerokosc}.png`) });
      }
    }
    await strona.evaluate(() => { globalThis.AsystentCRM.ocenImport = globalThis.ocenImportPrzedTestem; });
    await panel.locator("#analizuj-liste").click();
    const wartosci = () => tabela.locator("input.edycja-uczestnika").evaluateAll(pola => pola.map(pole => pole.value));
    const przed = await wartosci();
    const imie = tabela.getByLabel("Imię — rekord 2", { exact: true });
    await imie.fill("Alicja");
    await imie.evaluate(pole => { globalThis.edytowanePole = pole; });
    for (const szerokosc of [320, 800, 360]) {
      await ustawSzerokosc(szerokosc);
      sprawdz.equal(await imie.evaluate(pole => pole === globalThis.edytowanePole && pole.getRootNode().activeElement === pole), true);
      sprawdz.equal(await imie.inputValue(), "Alicja");
    }
    await imie.press("Enter");
    sprawdz.equal(await imie.inputValue(), "Alicja");
    await tabela.getByLabel("Nazwisko — rekord 2", { exact: true }).fill("NoweNazwisko");
    await tabela.getByLabel("Imię — rekord 2", { exact: true }).click();
    await strona.waitForTimeout(50);
    sprawdz.equal(await tabela.getByLabel("Nazwisko — rekord 2", { exact: true }).inputValue(), "NoweNazwisko");
    await tabela.locator("tbody tr").nth(1).locator(".zamiana-nazwy").click();
    sprawdz.equal(await tabela.getByLabel("Imię — rekord 2", { exact: true }).inputValue(), "NoweNazwisko");
    await tabela.locator("tbody tr").nth(1).getByRole("button", { name: "Pomiń", exact: true }).click();
    sprawdz.equal(await tabela.locator('[data-stan="pomin"]').textContent(), "Pominięty");
    const po = await wartosci();
    sprawdz.deepEqual(po.slice(6), przed.slice(6));
    sprawdz.equal(po[5], przed[5]);
    // Pusty e-mail pozostaje dostępny z klawiatury w zwartej karcie.
    const email = tabela.getByLabel("E-mail — rekord 2", { exact: true });
    await tabela.getByRole("button", { name: "Dodaj e-mail — rekord 2", exact: true }).click();
    sprawdz.ok((await email.boundingBox()).width > 100);
    await email.fill("nowy@example.pl"); await email.press("Enter");
    sprawdz.equal(await email.inputValue(), "nowy@example.pl");
    await panel.locator("#zwin").click();
    await panel.locator("#rozwin").click();
    sprawdz.equal(await email.inputValue(), "nowy@example.pl");
    // Błędny rekord zachowuje opis przyczyny i kontrolki naprawy.
    await panel.locator("#faktyczna").fill("Jan\nAnna Nowak");
    await panel.locator("#analizuj-liste").click();
    sprawdz.equal(await tabela.locator('[data-stan="bledny"]').textContent(), "! Sprawdź");
    sprawdz.ok((await tabela.locator(".opis-bledu").textContent()).length > 0);
    sprawdz.equal(await tabela.getByRole("button", { name: "Sprawdź poprawkę" }).count(), 1);
    sprawdz.equal(await strona.locator("#pole-crm").inputValue(), "Bez zmian");
    sprawdz.deepEqual(bledy, []);
    console.log("PASS: 27 osób, sześć szerokości, statusy, wysokość wierszy, brak overflow, edycja Enter/blur i resize, zamiana, pomijanie, e-maile, długie nazwisko, zwijanie i błędny rekord");
  } finally { await przegladarka.close(); }
})().catch(blad => { console.error(blad); process.exitCode = 1; });
