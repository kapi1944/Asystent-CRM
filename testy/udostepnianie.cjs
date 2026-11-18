"use strict";
const sprawdz = require("node:assert/strict");
const pliki = require("node:fs");
const sciezka = require("node:path");
const { chromium: silnik } = require(process.env.ASYSTENT_PLAYWRIGHT || "playwright");
const katalog = sciezka.resolve(__dirname, "..");
const katalogRozszerzenia = sciezka.resolve(process.env.ASYSTENT_PACZKA || katalog);
(async () => {
  for (const osoba of ["wlasciciel", "nowy-uzytkownik"]) {
    const profil = pliki.mkdtempSync(sciezka.join(__dirname, ".profil-f5-"));
    let kontekst;
    try {
      kontekst = await silnik.launchPersistentContext(profil, {
        executablePath: process.env.ASYSTENT_CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
        ignoreDefaultArgs: ["--disable-extensions"], args: ["--enable-unsafe-extension-debugging", "--disable-background-networking", "--disable-component-update", "--host-resolver-rules=MAP * ~NOTFOUND"]
      });
      const bledy = [];
      kontekst.on("page", strona => strona.on("pageerror", blad => bledy.push(blad.message)));
      await kontekst.route("https://**/*", trasa => trasa.fulfill({ contentType: "text/html", body: '<!doctype html><meta charset="utf-8"><h1>Test lokalny</h1><form><label>Imię<input value="POUFNE_F5"></label><input type="password" value="HASLO_F5"></form><table><tr><th>Imię i nazwisko</th></tr><tr><td>Testowy Uczestnik</td></tr></table>' }));
      const sesja = await kontekst.browser().newBrowserCDPSession();
      const oczekiwanieOpcji = kontekst.waitForEvent("page", { predicate: strona => strona.waitForURL(/\/ustawienia\.html$/).then(() => true), timeout: 10000 });
      const rozszerzenie = await sesja.send("Extensions.loadUnpacked", { path: katalogRozszerzenia });
      const adresOpcji = `chrome-extension://${rozszerzenie.id}/ustawienia.html`;
      const opcje = await oczekiwanieOpcji;
      await opcje.waitForURL(adresOpcji);
      await opcje.locator("#wybory").waitFor();
      await opcje.waitForFunction(() => !document.getElementById("wybory").disabled);
      const robotnik = kontekst.serviceWorkers()[0] || await kontekst.waitForEvent("serviceworker");
      const pamiec = () => robotnik.evaluate(() => chrome.storage.local.get(null));
      const poczatkowy = await pamiec();
      sprawdz.deepEqual(Object.keys(poczatkowy).sort(), ["asystentLogoCRM", "asystentUstawienia"]);
      sprawdz.deepEqual(poczatkowy.asystentLogoCRM, { wlaczone: true, wyswietlanaNazwa: "UŻYTKOWNIK" });
      sprawdz.equal(poczatkowy.asystentUstawienia.trybPanelu, "boczny");
      sprawdz.equal(await opcje.locator("#szablony").isChecked(), false);
      await opcje.locator("#sprawdz").click();
      await opcje.locator("#polaczenie").filter({ hasText: "Brak połączenia" }).waitFor();
      sprawdz.equal(await opcje.locator("#zakoncz").isDisabled(), true);
      const crm = await kontekst.newPage();
      await crm.goto("https://crm-semper.pl/cmr/wavepanel/?dane=TAJNY_ADRES_F5");
      await crm.waitForFunction(() => document.getElementById("asystent-crm-panel")?.classList.contains("boczny"));
      await opcje.bringToFront();
      await opcje.locator("#sprawdz").click();
      await opcje.waitForFunction(() => !document.getElementById("zakoncz").disabled);
      await opcje.locator("#zakoncz").click();
      await opcje.locator("#stan-konfiguracji").filter({ hasText: "Konfiguracja zakończona" }).waitFor();
      sprawdz.equal((await pamiec()).asystentUstawienia.konfiguracjaZakonczona, true);
      await opcje.locator("#tryb-panelu").selectOption("plywajacy");
      await opcje.locator("#zapisz").click();
      await crm.reload();
      const panel = crm.locator("#asystent-crm-panel");
      await panel.waitFor();
      sprawdz.equal(await panel.locator("#dokumenty").isVisible(), false);
      await panel.locator("summary").filter({ hasText: "Historia i ustawienia" }).click();
      sprawdz.equal(await panel.locator("#tryb-diagnostyczny").isVisible(), false);
      await panel.locator("#tryb-interfejsu").selectOption("zaawansowany");
      sprawdz.equal(await panel.locator("#dokumenty").isVisible(), true);
      await panel.locator("#tryb-diagnostyczny").check();
      sprawdz.equal(await panel.locator("#sekcja-diagnostyki").isVisible(), true);
      await panel.locator("#tryb-interfejsu").selectOption("standardowy");
      sprawdz.equal(await panel.locator("#sekcja-diagnostyki").isVisible(), false);
      await opcje.locator("#opis-problemu").fill("PRYWATNY_OPIS_F5");
      await opcje.locator("#kroki").fill("PRYWATNE_KROKI_F5");
      await opcje.locator("#przygotuj-raport").click();
      await opcje.waitForFunction(() => document.getElementById("raport").value.length > 0);
      const raport = await opcje.locator("#raport").inputValue();
      sprawdz.doesNotMatch(raport, /POUFNE|HASLO|TAJNY_ADRES|Testowy|PRYWATN/);
      sprawdz.equal(JSON.parse(raport).wersjaRozszerzenia, "1.1.0");
      await opcje.locator("#przygotuj-zgloszenie").click();
      sprawdz.doesNotMatch(await opcje.locator("#zgloszenie").inputValue(), /PRYWATN/);
      await opcje.locator("#dolacz-opis").check();
      await opcje.locator("#przygotuj-zgloszenie").click();
      sprawdz.match(await opcje.locator("#zgloszenie").inputValue(), /PRYWATNY_OPIS_F5/);
      await opcje.locator("#dolacz-opis").uncheck();
      sprawdz.equal(await opcje.locator("#kopiuj-zgloszenie").isDisabled(), true);
      await opcje.evaluate(() => {
        globalThis.skopiowane = [];
        Object.defineProperty(navigator, "clipboard", { value: { writeText: async tekst => skopiowane.push(tekst) }, configurable: true });
      });
      await opcje.locator("#kopiuj-wersje").click();
      await opcje.locator("#kopiuj-kroki").click();
      await opcje.locator("#kopiuj-raport").click();
      sprawdz.deepEqual(await opcje.evaluate(() => skopiowane), ["Asystent CRM\nWersja: 1.1.0", "PRYWATNE_KROKI_F5", raport]);
      sprawdz.doesNotMatch(JSON.stringify(await pamiec()), /PRYWATN|POUFNE|HASLO/);
      await crm.close();
      await opcje.locator("#przygotuj-raport").click();
      await opcje.waitForFunction(() => JSON.parse(document.getElementById("raport").value).polaczenie === "rozlaczono");
      const przed = await pamiec();
      await opcje.reload();
      await opcje.waitForFunction(() => !document.getElementById("wybory").disabled);
      sprawdz.deepEqual(await pamiec(), przed, "Samo otwarcie opcji nie nadpisuje ustawień");
      const pozaCRM = await kontekst.newPage();
      await pozaCRM.goto("https://crm-semper.pl/poza-crm/");
      sprawdz.equal(await pozaCRM.locator("#asystent-crm-panel").count(), 0);
      sprawdz.deepEqual(bledy, []);
      if (osoba === "wlasciciel") await opcje.screenshot({ path: sciezka.join(__dirname, "konfiguracja-f5.png"), fullPage: true });
      console.log(`PASS F5 — ${osoba}: czysty profil MV3, konfiguracja, pamięć, tryby UI, prywatność raportów, schowek, rozłączenie, zakres CRM`);
    } finally {
      await kontekst?.close();
      // Usuwamy wyłącznie katalog profilu utworzony przez ten test.
      if (sciezka.resolve(profil).startsWith(sciezka.resolve(__dirname) + sciezka.sep + ".profil-f5-")) pliki.rmSync(profil, { recursive: true, force: true });
    }
  }
})().catch(blad => { console.error(blad); process.exitCode = 1; });
