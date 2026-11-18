"use strict";
const sprawdz = require("node:assert/strict");
const pliki = require("node:fs");
const sciezka = require("node:path");
const { chromium: silnik } = require(process.env.ASYSTENT_PLAYWRIGHT || "playwright");
const katalog = sciezka.resolve(__dirname, "..");
const profil = pliki.mkdtempSync(sciezka.join(__dirname, ".profil-kalendarz-"));
(async () => {
  let kontekst;
  try {
    kontekst = await silnik.launchPersistentContext(profil, {
      executablePath: process.env.ASYSTENT_CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
      ignoreDefaultArgs: ["--disable-extensions"], args: ["--enable-unsafe-extension-debugging", "--disable-background-networking", "--disable-component-update", "--host-resolver-rules=MAP * ~NOTFOUND"]
    });
    // Prawdziwe MV3, odpowiedzi CRM pochodzą wyłącznie z lokalnego fixture.
    await kontekst.route("https://**/*", trasa => {
      const adres = new URL(trasa.request().url());
      let plik = sciezka.resolve(katalog, "." + adres.pathname);
      if (adres.pathname === "/cmr/wavepanel/szko.php") {
        const dokument = pliki.readFileSync(sciezka.join(__dirname, "kalendarz.html"), "utf8")
          .replace('<meta charset="utf-8">', '<meta charset="utf-8"><base href="https://crm-semper.pl/testy/">')
          .replace(/<script src="\.\.\/(?:kalendarz-ustawienia|kalendarz|kalendarz-crm|termin-formularz)\.js"><\/script>/g, "")
          .split("<script>")[0] + `<script>
            jQuery('#lokalny-od, #lokalny-do').datepicker({ dateFormat: 'yy-mm-dd', minDate: 0, showOn: 'focus' });
          </script>`;
        return trasa.fulfill({ contentType: "text/html", body: dokument });
      }
      if (!plik.startsWith(katalog + sciezka.sep) || !pliki.existsSync(plik) || !pliki.statSync(plik).isFile()) return trasa.abort();
      return trasa.fulfill({ body: pliki.readFileSync(plik), contentType: plik.endsWith(".js") ? "text/javascript" : plik.endsWith(".css") ? "text/css" : "text/html" });
    });
    const sesja = await kontekst.browser().newBrowserCDPSession();
    const rozszerzenie = await sesja.send("Extensions.loadUnpacked", { path: katalog });
    const robotnik = kontekst.serviceWorkers()[0] || await kontekst.waitForEvent("serviceworker");
    const karta = await kontekst.newPage();
    const bledy = [];
    karta.on("pageerror", blad => bledy.push(blad.message));
    await karta.goto("https://crm-semper.pl/cmr/wavepanel/szko.php");
    const pole = karta.locator("#lokalny-do");
    await karta.waitForFunction(() => !!jQuery.data(document.querySelector('#lokalny-do'), 'asystentKalendarz'));
    await pole.fill("2026-12-19"); await pole.press("Tab");
    const opcje = await kontekst.newPage();
    opcje.on("pageerror", blad => bledy.push(blad.message));
    await opcje.goto(`chrome-extension://${rozszerzenie.id}/ustawienia.html`);
    await opcje.locator("#kalendarz-miesiace").selectOption("3");
    await opcje.locator("#kalendarz-pionowy").check();
    sprawdz.equal(await opcje.locator("#kalendarz-podglad > div").count(), 3);
    await opcje.locator("#zapisz-kalendarz").click();
    await karta.waitForFunction(() => jQuery.data(document.querySelector('#lokalny-do'), 'asystentKalendarz').konfiguracja.liczbaMiesiecy === 3);
    for (const trybPanelu of ["plywajacy", "boczny"]) {
      await robotnik.evaluate(async trybPanelu => {
        const zapis = await chrome.storage.local.get('asystentUstawienia');
        await chrome.storage.local.set({ asystentUstawienia: { ...zapis.asystentUstawienia, trybPanelu } });
      }, trybPanelu);
      await pole.click();
      sprawdz.equal(await karta.locator('.ui-datepicker-month').count(), 3);
      sprawdz.equal(await pole.inputValue(), "2026-12-19");
      await pole.press("Escape");
    }
    await opcje.locator("#kalendarz-klasyczny").check();
    sprawdz.match(await opcje.locator("#kalendarz-podglad").textContent(), /Oryginalny kalendarz CRM/);
    await opcje.locator("#zapisz-kalendarz").click();
    await karta.waitForFunction(() => !jQuery.data(document.querySelector('#lokalny-do'), 'asystentKalendarz'));
    sprawdz.equal(await pole.evaluate(pole => jQuery(pole).datepicker('option', 'showOn')), 'focus');
    await opcje.reload();
    sprawdz.equal(await opcje.locator("#kalendarz-klasyczny").isChecked(), true);
    sprawdz.equal(await opcje.locator("#kalendarz-miesiace").inputValue(), '3');
    await opcje.locator("#kalendarz-ulepszony").check();
    await opcje.locator("#zapisz-kalendarz").click();
    await karta.waitForFunction(() => !!jQuery.data(document.querySelector('#lokalny-do'), 'asystentKalendarz'));
    await pole.click();
    sprawdz.equal(await karta.locator('.ui-datepicker-month').count(), 3);
    await pole.press("Escape");
    await opcje.screenshot({ path: sciezka.join(__dirname, 'kalendarz-ustawienia.png'), fullPage: true });
    const zapis = await robotnik.evaluate(() => chrome.storage.local.get(null));
    sprawdz.equal(zapis.asystentKalendarzCRM.uklad, 'pionowy');
    sprawdz.ok(zapis.asystentUstawienia);
    sprawdz.deepEqual(bledy, []);
    console.log('PASS: prawdziwe MV3, ISOLATED/MAIN, storage.onChanged, ustawienia i podgląd, trwałość, klasyczny/ulepszony, oba tryby panelu bez otwartego panelu, zachowanie dat');
  } finally {
    if (kontekst) await kontekst.close();
    pliki.rmSync(profil, { recursive: true, force: true });
  }
})().catch(blad => { console.error(blad); process.exitCode = 1; });
