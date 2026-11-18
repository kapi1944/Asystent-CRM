"use strict";
const sciezka = require("node:path");
const sprawdz = require("node:assert/strict");
const pliki = require("node:fs");
const { chromium: silnik } = require(process.env.ASYSTENT_PLAYWRIGHT || "playwright");
const katalog = sciezka.resolve(__dirname, "..");

(async () => {
  const profil = pliki.mkdtempSync(sciezka.join(__dirname, ".profil-mv3-"));
  let kontekst;
  try {
    kontekst = await silnik.launchPersistentContext(profil, {
      executablePath: process.env.ASYSTENT_CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe",
      headless: true, ignoreDefaultArgs: ["--disable-extensions"],
      args: ["--enable-unsafe-extension-debugging", "--disable-background-networking", "--disable-component-update", "--host-resolver-rules=MAP * ~NOTFOUND"]
    });
    const sesja = await kontekst.browser().newBrowserCDPSession();
    await sesja.send("Extensions.loadUnpacked", { path: katalog });
    const robotnik = kontekst.serviceWorkers()[0] || await kontekst.waitForEvent("serviceworker");
    await robotnik.evaluate(async () => {
      // Scenariusz istniejącej instalacji z panelem pływającym; czystą bada test F5.
      while (!(await chrome.storage.local.get("asystentUstawienia")).asystentUstawienia) await new Promise(rozwiaz => setTimeout(rozwiaz, 20));
      await chrome.storage.local.set({ asystentUstawienia: { trybPanelu: "plywajacy" } });
    });
    await kontekst.route("https://crm-semper.pl/**", trasa => trasa.fulfill({ status: 200, contentType: "text/html", body: '<!doctype html><meta charset="utf-8"><h1>Test MV3 bez sieci</h1><table><tr><th>Imię i nazwisko</th></tr><tr><td>Jan Kowalski</td></tr></table>' }));
    const strona = await kontekst.newPage();
    await strona.goto("https://crm-semper.pl/cmr/wavepanel/?test=mv3");
    const panel = strona.locator("#asystent-crm-panel");
    await panel.waitFor({ timeout: 10000 });
    await panel.locator("#ustawienia-uczestnikow > summary").click();
    await panel.locator("#tabela").selectOption("0");
    await panel.locator("#faktyczna").fill("Kowalski Jan");
    await panel.locator("#analizuj-liste").click();
    await panel.locator("#porownaj").click();
    sprawdz.equal(await strona.locator("tr.asystent-crm-zgodny").count(), 1);
    await panel.locator("#zwin").click();
    await strona.reload();
    await panel.locator("#rozwin").waitFor();
    await panel.locator("#panel").waitFor({ state: "hidden" });
    sprawdz.equal(await panel.locator("#panel").isVisible(), false);
    await strona.goto("https://crm-semper.pl/inny-zakres/");
    sprawdz.equal(await strona.locator("#asystent-crm-panel").count(), 0);
    console.log("OK: Chrome załadował Manifest V3, content script w izolowanym świecie, rzeczywiste chrome.storage i ograniczenie zakresu adresów.");
  } finally {
    await kontekst?.close();
    if (sciezka.resolve(profil).startsWith(sciezka.resolve(__dirname) + sciezka.sep + ".profil-mv3-")) pliki.rmSync(profil, { recursive: true, force: true });
  }
})().catch(blad => { console.error("Nie zweryfikowano ładowania MV3 w tym Chrome:", blad.message); process.exitCode = 1; });
