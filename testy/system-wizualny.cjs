"use strict";
const sprawdz = require("node:assert/strict");
const pliki = require("node:fs");
const sciezka = require("node:path");
const { chromium: silnik } = require(process.env.ASYSTENT_PLAYWRIGHT || "playwright");
const katalog = sciezka.resolve(__dirname, "..");
const profil = pliki.mkdtempSync(sciezka.join(__dirname, ".profil-wizualny-"));
function kontrast(pierwszy, drugi) {
  const luminancja = kolor => kolor.match(/\d+(?:\.\d+)?/g).slice(0, 3).map(Number).map(kanal => {
    kanal /= 255;
    return kanal <= .04045 ? kanal / 12.92 : ((kanal + .055) / 1.055) ** 2.4;
  }).reduce((suma, kanal, indeks) => suma + kanal * [.2126, .7152, .0722][indeks], 0);
  const jasnosci = [luminancja(pierwszy), luminancja(drugi)].sort((pierwsza, druga) => druga - pierwsza);
  return (jasnosci[0] + .05) / (jasnosci[1] + .05);
}
(async () => {
  let kontekst;
  try {
    kontekst = await silnik.launchPersistentContext(profil, {
      executablePath: process.env.ASYSTENT_CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
      ignoreDefaultArgs: ["--disable-extensions"], args: ["--enable-unsafe-extension-debugging", "--disable-background-networking", "--disable-component-update", "--host-resolver-rules=MAP * ~NOTFOUND"]
    });
    const bledy = [];
    kontekst.on("page", strona => strona.on("pageerror", blad => bledy.push(blad.message)));
    const sesja = await kontekst.browser().newBrowserCDPSession();
    const rozszerzenie = await sesja.send("Extensions.loadUnpacked", { path: katalog });
    const robotnik = kontekst.serviceWorkers()[0] || await kontekst.waitForEvent("serviceworker");
    await robotnik.evaluate(async () => {
      for (let proba = 0; proba < 100 && !(await chrome.storage.local.get("asystentUstawienia")).asystentUstawienia; proba++) await new Promise(rozwiaz => setTimeout(rozwiaz, 20));
      await chrome.storage.local.set({ asystentUstawienia: { trybPanelu: "plywajacy", trybInterfejsu: "standardowy" } });
    });
    await kontekst.route("https://**/*", trasa => trasa.fulfill({ contentType: "text/html", body: `<!doctype html><meta charset="utf-8"><style>#pole-crm { color: rgb(12,34,56); background: rgb(240,240,240); border: 3px solid rgb(40,50,60); font: 17px Arial; }</style><h1>Uczestnicy szkolenia</h1><form><label>Pole CRM<input id="pole-crm" value="Nie zmieniaj"></label></form><table><tr><th>Imię</th><th>Nazwisko</th></tr><tr><td>Anna</td><td>Nowak</td></tr></table>` }));
    const strona = await kontekst.newPage();
    await strona.setViewportSize({ width: 1280, height: 1000 });
    await strona.goto("https://crm-semper.pl/cmr/wavepanel/");
    const panel = strona.locator("#asystent-crm-panel");
    await panel.waitFor();
    const stylCRM = await strona.locator("#pole-crm").evaluate(pole => {
      const styl = getComputedStyle(pole);
      return [pole.value, styl.color, styl.backgroundColor, styl.borderTopWidth, styl.fontSize];
    });
    sprawdz.deepEqual(stylCRM, ["Nie zmieniaj", "rgb(12, 34, 56)", "rgb(240, 240, 240)", "3px", "17px"]);
    for (const [szerokosc, wysokosc] of [[320, 300], [370, 680], [700, 850]]) {
      await robotnik.evaluate(async ([szerokosc, wysokosc]) => {
        const zapis = await chrome.storage.local.get("asystentUstawienia");
        await chrome.storage.local.set({ asystentUstawienia: { ...zapis.asystentUstawienia, rozmiarPanelu: { szerokosc, wysokosc } } });
      }, [szerokosc, wysokosc]);
      await strona.reload();
      await panel.waitFor();
      await panel.locator("#faktyczna").fill("Anna\tNowak\nJan\tKowalski\nMaria\tKamińska-Kołacz");
      await panel.locator("#kolejnosc").selectOption("imie-nazwisko");
      await panel.locator("#analizuj-liste").click();
      sprawdz.equal(await panel.locator(".metryka").count(), 4);
      sprawdz.equal(await panel.locator(".tresc").evaluate(wezel => wezel.scrollWidth <= wezel.clientWidth), true, `Brak poziomego przewijania całego panelu ${szerokosc}`);
      const przycisk = panel.locator("#analizuj-liste");
      const kolory = await przycisk.evaluate(wezel => { const styl = getComputedStyle(wezel); return [styl.color, styl.backgroundColor]; });
      sprawdz.ok(kontrast(...kolory) >= 4.5, "Kontrast przycisku głównego");
      await panel.locator("#faktyczna").focus();
      await strona.keyboard.press("Tab");
      sprawdz.equal(await panel.locator("#kolejnosc").evaluate(wezel => wezel.matches(":focus-visible") && getComputedStyle(wezel).outlineStyle !== "none"), true);
      await panel.locator("#faktyczna").scrollIntoViewIfNeeded();
      await panel.screenshot({ path: sciezka.join(__dirname, `v1-panel-${szerokosc}.png`) });
    }
    await strona.emulateMedia({ reducedMotion: "reduce" });
    sprawdz.equal(await panel.locator("#panel").evaluate(wezel => getComputedStyle(wezel).transitionDuration), "0s");
    await strona.evaluate(() => {
      const korzen = document.getElementById("asystent-crm-panel").shadowRoot;
      for (const typ of ["SUCCESS", "WARNING", "ERROR"]) {
        const komunikat = document.createElement("p"); komunikat.dataset.statusTyp = typ; komunikat.textContent = "Tekstowy opis statusu"; korzen.querySelector(".tresc").append(komunikat);
      }
    });
    for (const typ of ["SUCCESS", "WARNING", "ERROR"]) {
      const kolory = await panel.locator(`[data-status-typ=${typ}]`).last().evaluate(wezel => {
        const styl = getComputedStyle(wezel); return [styl.color, styl.backgroundColor];
      });
      sprawdz.ok(kontrast(...kolory) >= 4.5, `Kontrast komunikatu ${typ}`);
    }
    const ustawienia = await kontekst.newPage();
    await ustawienia.goto(`chrome-extension://${rozszerzenie.id}/ustawienia.html`);
    await ustawienia.setViewportSize({ width: 360, height: 640 });
    await ustawienia.waitForFunction(() => !document.getElementById("wybory").disabled);
    sprawdz.equal(await ustawienia.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await ustawienia.screenshot({ path: sciezka.join(__dirname, "v1-ustawienia-360.png"), fullPage: true });
    const generator = await kontekst.newPage();
    await generator.goto(`chrome-extension://${rozszerzenie.id}/program-generator.html`);
    await generator.setViewportSize({ width: 360, height: 640 });
    await generator.locator("#zrodlo").fill("Program szkolenia\nModuł 1: Praca z klientem\n1. Ustalenie potrzeb\n2. Dalsze działania");
    await generator.locator("#parsuj-program").click();
    await generator.locator("#tryb-podglad").click();
    sprawdz.equal(await generator.locator("#tryb-podglad").getAttribute("aria-pressed"), "true");
    sprawdz.equal(await generator.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await generator.screenshot({ path: sciezka.join(__dirname, "v1-generator-360.png"), fullPage: true });
    sprawdz.deepEqual(bledy, []);
    console.log("PASS V1: rzeczywiste MV3 i lokalne CSS, panel 320×300 / 370×680 / 700×850, lokalne przewijanie tabeli, metryki, klawiatura/fokus, kontrast >=4.5, ograniczenie animacji, konfiguracja i generator 360 px, zachowanie stylu i wartości pola CRM");
  } finally {
    await kontekst?.close();
    // Sprzątanie obejmuje wyłącznie utworzony przez test katalog profilu.
    if (sciezka.resolve(profil).startsWith(sciezka.resolve(__dirname) + sciezka.sep + ".profil-wizualny-")) pliki.rmSync(profil, { recursive: true, force: true });
  }
})().catch(blad => { console.error(blad); process.exitCode = 1; });
