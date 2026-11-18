"use strict";
const sprawdz = require("node:assert/strict");
const sciezka = require("node:path");
const { chromium: silnik } = require(process.env.ASYSTENT_PLAYWRIGHT || "playwright");
const katalog = sciezka.resolve(__dirname, "..");
(async () => {
  const przegladarka = await silnik.launch({ executablePath: process.env.ASYSTENT_CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
    args: ["--disable-background-networking", "--disable-component-update", "--host-resolver-rules=MAP * ~NOTFOUND"] });
  try {
    const strona = await przegladarka.newPage({ viewport: { width: 1280, height: 900 } });
    const bledy = [];
    strona.on("pageerror", blad => bledy.push(blad.message));
    await strona.route("**/*", trasa => trasa.fulfill({ contentType: "text/html", body: "<!doctype html><html><body><h1>Test panelu</h1></body></html>" }));
    await strona.addInitScript(() => {
      const zapis = JSON.parse(localStorage.getItem("pamiec") || "{}");
      globalThis.liczbaZapisow = 0;
      globalThis.chrome = { runtime: { getManifest: () => ({ version: "1.1.0" }) }, storage: { local: {
        get: async () => zapis,
        set: async dane => { globalThis.liczbaZapisow++; Object.assign(zapis, dane); localStorage.setItem("pamiec", JSON.stringify(zapis)); },
        remove: async klucz => { delete zapis[klucz]; }
      } } };
    });
    const uruchom = async () => {
      await require("./style.cjs")(strona);
      for (const nazwa of ["slowniki-pesel-dane.js", "slowniki-pesel.js", "uczestnicy.js", "statusy.js", "zgloszenia.js", "dom.js", "diagnostyka.js", "dokumenty.js", "panel.js"]) await strona.addScriptTag({ path: sciezka.join(katalog, nazwa) });
      await strona.locator("#asystent-crm-panel").waitFor();
      await strona.evaluate(() => AsystentCRM.gotowoscPanelu);
    };
    const panel = strona.locator("#asystent-crm-panel");
    const pozycja = () => panel.boundingBox();
    const przeciagnij = async (x, y) => {
      const kontrolkaUchwytu = panel.locator(await panel.locator("#panel").isVisible() ? "header strong" : "#rozwin");
      // Widoczny panel może jeszcze kończyć animację rozwijania; hover czeka na stabilne położenie.
      await kontrolkaUchwytu.hover();
      const uchwyt = await kontrolkaUchwytu.boundingBox();
      // W wąskim nagłówku stałe przesunięcie 20 px może wskazać sąsiedni przycisk.
      const poczatekX = uchwyt.x + Math.min(20, uchwyt.width / 2);
      const poczatekY = uchwyt.y + Math.min(10, uchwyt.height / 2);
      await strona.mouse.move(poczatekX, poczatekY);
      await strona.mouse.down();
      await strona.mouse.move(poczatekX + x, poczatekY + y, { steps: 5 });
      await strona.mouse.up();
    };
    const wEkranie = async () => {
      const obszar = await pozycja();
      const ekran = strona.viewportSize();
      sprawdz.ok(obszar.x >= 10 && obszar.y >= 10);
      sprawdz.ok(obszar.x + obszar.width <= ekran.width - 9);
      sprawdz.ok(obszar.y + obszar.height <= ekran.height - 9);
    };
    await strona.goto("https://crm-semper.pl/cmr/wavepanel/");
    await uruchom();
    const poczatkowa = await pozycja();
    sprawdz.equal(poczatkowa.x, 900);
    sprawdz.equal(poczatkowa.y, 12);
    sprawdz.equal(await panel.evaluate(wezel => getComputedStyle(wezel).position), "fixed");
    sprawdz.equal(await panel.locator("#skala-wartosc").textContent(), "90%");
    sprawdz.equal(await panel.locator("#narzedzia-diagnostyczne").evaluate(wezel => wezel.open), false);
    sprawdz.equal(await panel.locator("#skala-domyslna").getAttribute("aria-label"), "Przywróć skalę 100%");
    await panel.locator("#skala-zwieksz").click();
    sprawdz.equal(await panel.locator("#skala-wartosc").textContent(), "100%");
    sprawdz.equal(await panel.locator("#tresc").evaluate(wezel => wezel.style.zoom), "1");
    sprawdz.equal(await strona.evaluate(() => document.body.style.zoom), "", "skala nie zmienia strony CRM");
    sprawdz.equal(await strona.evaluate(() => JSON.parse(localStorage.getItem("pamiec")).asystentUstawienia.skalaPaneluPlywajacego), 100);
    await panel.locator("#skala-zmniejsz").click();
    await panel.locator("#skala-zmniejsz").click();
    sprawdz.equal(await panel.locator("#skala-wartosc").textContent(), "80%");
    await panel.locator("#skala-zmniejsz").click();
    sprawdz.equal(await panel.locator("#skala-wartosc").textContent(), "70%");
    sprawdz.equal(await panel.locator("#skala-zmniejsz").isDisabled(), true);
    await panel.locator("#skala-zwieksz").click();
    await panel.locator("#skala-zwieksz").click();
    await panel.locator("#skala-zwieksz").click();
    await panel.locator("#skala-zwieksz").click();
    await panel.locator("#skala-zwieksz").click();
    sprawdz.equal(await panel.locator("#skala-wartosc").textContent(), "120%");
    sprawdz.equal(await panel.locator("#skala-zwieksz").isDisabled(), true);
    await panel.locator("#skala-domyslna").click();
    await strona.reload(); await uruchom();
    sprawdz.equal(await panel.locator("#skala-wartosc").textContent(), "100%", "skala zostaje odtworzona po ponownym otwarciu");
    await przeciagnij(-300, 80);
    sprawdz.equal((await pozycja()).x, 600);
    sprawdz.equal((await pozycja()).y, 92);
    await panel.locator("#panel").waitFor({ state: "visible" });
    sprawdz.equal(await panel.locator("#panel").isVisible(), true);
    const ustawStan = async (szerokosc = 500, wysokosc = 400) => {
      await strona.evaluate(({ szerokosc, wysokosc }) => localStorage.setItem("pamiec", JSON.stringify({
        asystentUstawienia: { pozycjaPanelu: { x: 300, y: 200 }, rozmiarPanelu: { szerokosc, wysokosc } }
      })), { szerokosc, wysokosc });
      await strona.reload(); await uruchom();
    };
    const zmienRozmiar = async (kierunek, x, y, wTrakcie) => {
      const uchwyt = await panel.locator(`.rozmiar[data-kierunek="${kierunek}"]`).boundingBox();
      await strona.mouse.move(uchwyt.x + uchwyt.width / 2 + (kierunek === "SE" ? 2 : 0), uchwyt.y + uchwyt.height / 2 + (kierunek === "SE" ? 2 : 0));
      await strona.mouse.down();
      const punkt = {};
      // Końcowy punkt opieramy na tej samej strefie chwytania co pointerdown.
      punkt.x = uchwyt.x + uchwyt.width / 2 + (kierunek === "SE" ? 2 : 0);
      punkt.y = uchwyt.y + uchwyt.height / 2 + (kierunek === "SE" ? 2 : 0);
      await strona.mouse.move(punkt.x + x, punkt.y + y, { steps: 6 });
      if (wTrakcie) await wTrakcie();
      await strona.mouse.up();
    };
    let liczbaProb = 0;
    for (const kierunek of ["N", "S", "E", "W", "NE", "NW", "SE", "SW"]) {
      await ustawStan();
      const przed = await pozycja();
      const przesuniecieX = kierunek.includes("W") ? -40 : kierunek.includes("E") ? 40 : 0;
      const przesuniecieY = kierunek.includes("N") ? -30 : kierunek.includes("S") ? 30 : 0;
      const zapisy = await strona.evaluate(() => globalThis.liczbaZapisow);
      await zmienRozmiar(kierunek, przesuniecieX, przesuniecieY, async () => {
        sprawdz.equal(await strona.evaluate(() => globalThis.liczbaZapisow), zapisy, "brak zapisu podczas pointermove");
        sprawdz.equal(await panel.evaluate(wezel => wezel.classList.contains("przesuwany")), false, "resize nie uruchamia drag");
        await panel.locator("header").dispatchEvent("pointerdown", { isPrimary: true, button: 0, pointerId: 1, clientX: 500, clientY: 220 });
      });
      const po = await pozycja();
      sprawdz.deepEqual(po, { x: przed.x + Math.min(0, przesuniecieX), y: przed.y + Math.min(0, przesuniecieY),
        width: przed.width + Math.abs(przesuniecieX), height: przed.height + Math.abs(przesuniecieY) }, kierunek);
      sprawdz.equal(await strona.evaluate(() => globalThis.liczbaZapisow), zapisy + 1);
      const zapis = await strona.evaluate(() => JSON.parse(localStorage.getItem("pamiec")).asystentUstawienia);
      sprawdz.deepEqual(zapis.rozmiarPanelu, { szerokosc: po.width, wysokosc: po.height });
      sprawdz.deepEqual(zapis.pozycjaPanelu, { x: po.x, y: po.y });
      await strona.reload(); await uruchom();
      sprawdz.deepEqual(await pozycja(), po, "odtworzenie pozycji i rozmiaru " + kierunek);
      liczbaProb++;
    }
    for (const [kierunek, x, y, oczekiwany] of [
      ["E", -5000, 0, { x: 300, y: 200, width: 320, height: 400 }],
      ["W", 5000, 0, { x: 480, y: 200, width: 320, height: 400 }],
      ["S", 0, -5000, { x: 300, y: 200, width: 500, height: 300 }],
      ["N", 0, 5000, { x: 300, y: 300, width: 500, height: 300 }],
      ["SE", 5000, 5000, { x: 300, y: 200, width: 970, height: 690 }],
      ["NW", -5000, -5000, { x: 10, y: 10, width: 790, height: 590 }]
    ]) {
      await ustawStan(); await zmienRozmiar(kierunek, x, y);
      sprawdz.deepEqual(await pozycja(), oczekiwany); await wEkranie(); liczbaProb++;
    }
    await zmienRozmiar("SE", 5000, 5000);
    sprawdz.deepEqual(await pozycja(), { x: 10, y: 10, width: 1260, height: 880 });
    liczbaProb++;
    await ustawStan();
    await przeciagnij(-100, -80);
    sprawdz.deepEqual(await pozycja(), { x: 200, y: 120, width: 500, height: 400 });
    sprawdz.equal(await panel.evaluate(wezel => wezel.classList.contains("skalowany")), false);
    await zmienRozmiar("W", -100, 0);
    await zmienRozmiar("SE", 100, 50);
    const powiekszony = await pozycja();
    sprawdz.deepEqual(powiekszony, { x: 100, y: 120, width: 700, height: 450 });
    await panel.locator("#zwin").click();
    await panel.locator("#panel").waitFor({ state: "hidden" });
    sprawdz.equal(await panel.locator(".rozmiar").first().isVisible(), false);
    const zwinietyUchwyt = await panel.locator("#rozwin").boundingBox();
    sprawdz.equal(zwinietyUchwyt.x + zwinietyUchwyt.width, powiekszony.x + powiekszony.width);
    await panel.locator('.rozmiar[data-kierunek="SE"]').dispatchEvent("pointerdown", { isPrimary: true, button: 0, pointerId: 1 });
    sprawdz.equal(await panel.evaluate(wezel => wezel.classList.contains("skalowany")), false);
    await strona.reload(); await uruchom();
    await panel.locator("#rozwin").click();
    await panel.locator("#panel").waitFor({ state: "visible" });
    sprawdz.deepEqual(await pozycja(), powiekszony);
    await przeciagnij(30, 30);
    sprawdz.deepEqual(await pozycja(), { ...powiekszony, x: 130, y: 150 });
    const naglowekDrag = await panel.locator("header strong").boundingBox();
    await strona.mouse.move(naglowekDrag.x + 20, naglowekDrag.y + 10); await strona.mouse.down();
    await panel.locator('.rozmiar[data-kierunek="E"]').dispatchEvent("pointerdown", { isPrimary: true, button: 0, pointerId: 1 });
    await strona.mouse.move(naglowekDrag.x + 40, naglowekDrag.y + 30); await strona.mouse.up();
    sprawdz.equal((await pozycja()).width, 700, "drag blokuje resize");
    liczbaProb += 7;
    await strona.setViewportSize({ width: 480, height: 320 });
    await strona.waitForFunction(() => document.querySelector("#asystent-crm-panel").getBoundingClientRect().width === 460);
    await wEkranie();
    sprawdz.deepEqual(await strona.evaluate(() => JSON.parse(localStorage.getItem("pamiec")).asystentUstawienia.rozmiarPanelu), { szerokosc: 700, wysokosc: 450 });
    await strona.setViewportSize({ width: 1280, height: 900 });
    await strona.waitForFunction(() => document.querySelector("#asystent-crm-panel").getBoundingClientRect().width === 700);
    sprawdz.equal((await pozycja()).height, 450);
    liczbaProb++;
    await ustawStan(370, 680);
    await panel.locator("#kolejnosc").selectOption("imie-nazwisko");
    await panel.locator("#faktyczna").fill("Jan Kowalski\tjan.kowalski@example.pl\nAnna Nowak\tanna.nowak@example.pl");
    await panel.locator("#skala-zwieksz").click();
    sprawdz.equal(await panel.locator("#faktyczna").inputValue(), "Jan Kowalski\tjan.kowalski@example.pl\nAnna Nowak\tanna.nowak@example.pl", "zmiana skali zachowuje edytowane pole");
    await panel.locator("#analizuj-liste").click();
    sprawdz.equal(await panel.locator("#alert").textContent(), "✓ Lista przeanalizowana");
    sprawdz.match(await panel.locator("#alert").getAttribute("title"), /Lista przeanalizowana.*Podgląd jest gotowy/);
    const tabelaPodgladu = panel.locator("#podglad-importu table");
    sprawdz.deepEqual(await tabelaPodgladu.locator("th").allTextContents(), ["LP", "⇄", "Imię", "Nazwisko", "E-mail", "Status", "Akcje"]);
    const przewijanie = panel.locator(".przewijanie-tabeli");
    sprawdz.equal(await przewijanie.evaluate(wezel => wezel.scrollWidth <= wezel.clientWidth), true, "wąski panel korzysta z kart bez przewijania poziomego");
    await tabelaPodgladu.scrollIntoViewIfNeeded();
    await panel.locator("#skala-zmniejsz").click();
    sprawdz.equal(await panel.locator("#skala-wartosc").textContent(), "90%");
    await panel.screenshot({ path: sciezka.join(__dirname, "panel-skala-90.png") });
    await panel.locator("#skala-domyslna").click();
    await panel.screenshot({ path: sciezka.join(__dirname, "panel-skala-100.png") });
    for (let krok = 0; krok < 3; krok++) await panel.locator("#skala-zmniejsz").click();
    sprawdz.equal(await panel.locator("#skala-wartosc").textContent(), "70%");
    await panel.screenshot({ path: sciezka.join(__dirname, "panel-skala-70.png") });
    await panel.locator("#skala-domyslna").click();
    const naglowekDiagnostyki = panel.locator("#narzedzia-diagnostyczne > summary");
    await naglowekDiagnostyki.scrollIntoViewIfNeeded();
    await naglowekDiagnostyki.click();
    await panel.screenshot({ path: sciezka.join(__dirname, "panel-diagnostyka.png") });
    await naglowekDiagnostyki.click();
    await panel.locator("#skala-zmniejsz").click();
    await panel.screenshot({ path: sciezka.join(__dirname, "panel-resize-domyslny.png") });
    await przeciagnij(300, 0);
    await zmienRozmiar("W", -330, 0);
    sprawdz.equal((await pozycja()).width, 700);
    sprawdz.equal(await przewijanie.evaluate(wezel => wezel.scrollWidth <= wezel.clientWidth), true,
      JSON.stringify(await przewijanie.evaluate(wezel => ({ widok: wezel.clientWidth, zawartosc: wezel.scrollWidth, tabela: wezel.querySelector("table").getBoundingClientRect().width }))));
    sprawdz.equal(await panel.locator("#obszar-przewijania").evaluate(wezel => wezel.scrollWidth <= wezel.clientWidth), true);
    sprawdz.equal(await tabelaPodgladu.locator("tbody tr").first().evaluate(wiersz => getComputedStyle(wiersz).display), "table-row", "szeroki układ korzysta z kompensowanej szerokości przy skali 90%");
    const przyciskZamiany = await tabelaPodgladu.locator("button.zamiana-nazwy").first().boundingBox();
    const komorkaZamiany = await tabelaPodgladu.locator("td:nth-child(2)").first().boundingBox();
    sprawdz.ok(Math.abs(przyciskZamiany.width - przyciskZamiany.height) < 1, "kwadratowy przycisk");
    sprawdz.ok(Math.abs(przyciskZamiany.x + przyciskZamiany.width / 2 - komorkaZamiany.x - komorkaZamiany.width / 2) < 1, "przycisk wyśrodkowany");
    await tabelaPodgladu.getByLabel("Imię — rekord 1", { exact: true }).click();
    sprawdz.equal(await przewijanie.evaluate(wezel => wezel.scrollWidth <= wezel.clientWidth), true, "edytor nie rozpycha tabeli");
    await panel.screenshot({ path: sciezka.join(__dirname, "panel-resize-szeroki.png") });
    liczbaProb += 3;
    await ustawStan(370, 680);
    await przeciagnij(300, -108);
    const zapisana = await strona.evaluate(() => JSON.parse(localStorage.getItem("pamiec")).asystentUstawienia.pozycjaPanelu);
    sprawdz.deepEqual(zapisana, { x: 600, y: 92 });
    await strona.reload(); await uruchom();
    sprawdz.equal((await pozycja()).x, 600);
    sprawdz.equal((await pozycja()).y, 92);
    const przedZwinieciem = await pozycja();
    await panel.locator("#zwin").click();
    const uchwytPrawy = await panel.locator("#rozwin").boundingBox();
    sprawdz.equal(uchwytPrawy.x + uchwytPrawy.width, przedZwinieciem.x + przedZwinieciem.width);
    await panel.locator("#panel").waitFor({ state: "hidden" });
    sprawdz.deepEqual(await pozycja(), przedZwinieciem);
    sprawdz.equal(await panel.locator("#panel").evaluate(wezel => wezel.inert), true);
    await panel.locator("#rozwin").click();
    await panel.locator("#panel").waitFor({ state: "visible" });
    sprawdz.deepEqual(await pozycja(), przedZwinieciem);
    for (const [x, y] of [[-5000, 0], [5000, 0], [0, -5000], [0, 5000]]) {
      await przeciagnij(x, y); await wEkranie();
      const obszar = await pozycja();
      if (x < 0) sprawdz.equal(obszar.x, 10);
      if (x > 0) sprawdz.equal(obszar.x + obszar.width, 1270);
      if (y < 0) sprawdz.equal(obszar.y, 10);
      if (y > 0) sprawdz.equal(obszar.y + obszar.height, 890);
    }
    await panel.locator("header strong").click();
    await panel.locator("#panel").waitFor({ state: "hidden" });
    sprawdz.equal(await panel.locator("#panel").isVisible(), false);
    const zwinieta = await pozycja();
    await przeciagnij(-250, -150);
    sprawdz.equal((await pozycja()).x, zwinieta.x - 250);
    sprawdz.equal((await pozycja()).y, Math.max(10, zwinieta.y - 150));
    await panel.locator("#panel").waitFor({ state: "hidden" });
    sprawdz.equal(await panel.locator("#panel").isVisible(), false);
    await przeciagnij(5000, 5000); await wEkranie();
    await panel.locator("#rozwin").click();
    await panel.locator("#panel").waitFor({ state: "visible" });
    sprawdz.equal(await panel.locator("#panel").isVisible(), true);
    await wEkranie();
    await panel.locator("#zwin").click();
    await panel.locator("#panel").waitFor({ state: "hidden" });
    sprawdz.equal(await panel.locator("#panel").isVisible(), false);
    await panel.locator("#rozwin").click();
    const przed = await pozycja();
    await panel.locator("#faktyczna").fill("Jan Kowalski");
    sprawdz.deepEqual(await pozycja(), przed);
    const naglowek = await panel.locator("header strong").boundingBox();
    await strona.mouse.move(naglowek.x + 10, naglowek.y + 10);
    await strona.mouse.down();
    await strona.mouse.move(naglowek.x + 12, naglowek.y + 11);
    await strona.mouse.up();
    await panel.locator("#panel").waitFor({ state: "hidden" });
    sprawdz.equal(await panel.locator("#panel").isVisible(), false);
    sprawdz.equal((await pozycja()).x, przed.x);
    await panel.locator("#rozwin").click();
    const uchwytAnulowania = await panel.locator("header strong").boundingBox();
    await strona.mouse.move(uchwytAnulowania.x + 10, uchwytAnulowania.y + 10);
    await strona.mouse.down();
    await strona.mouse.move(uchwytAnulowania.x + 30, uchwytAnulowania.y + 30);
    await strona.evaluate(() => window.dispatchEvent(new PointerEvent("pointercancel", { pointerId: 1 })));
    await strona.mouse.up();
    sprawdz.equal(await panel.evaluate(wezel => wezel.classList.contains("przesuwany")), false);
    await przeciagnij(-20, -20);
    await panel.locator("#panel").waitFor({ state: "visible" });
    sprawdz.equal(await panel.locator("#panel").isVisible(), true);
    await strona.setViewportSize({ width: 480, height: 320 });
    await strona.waitForFunction(() => document.querySelector("#asystent-crm-panel").getBoundingClientRect().right <= innerWidth - 9);
    await wEkranie();
    await strona.evaluate(() => localStorage.setItem("pamiec", JSON.stringify({ asystentUstawienia: { pozycjaPanelu: { x: 9999, y: -9999 } } })));
    await strona.reload(); await uruchom(); await wEkranie();
    sprawdz.equal((await pozycja()).y, 10);
    await strona.setViewportSize({ width: 240, height: 180 });
    await strona.waitForFunction(() => document.querySelector("#asystent-crm-panel").getBoundingClientRect().right <= innerWidth - 9);
    await wEkranie();
    await strona.evaluate(() => localStorage.removeItem("pamiec"));
    await strona.reload(); await uruchom(); await wEkranie();
    await strona.setViewportSize({ width: 1280, height: 900 });
    await ustawStan();
    for (const [kierunek, kursor] of [["N", "ns-resize"], ["S", "ns-resize"], ["E", "ew-resize"], ["W", "ew-resize"],
      ["NW", "nwse-resize"], ["SE", "nwse-resize"], ["NE", "nesw-resize"], ["SW", "nesw-resize"]]) {
      sprawdz.equal(await panel.locator(`.rozmiar[data-kierunek="${kierunek}"]`).evaluate(wezel => getComputedStyle(wezel).cursor), kursor);
    }
    await zmienRozmiar("E", 30, 0, async () => {
      await strona.evaluate(() => window.dispatchEvent(new PointerEvent("pointercancel", { pointerId: 1 })));
      sprawdz.equal(await panel.evaluate(wezel => wezel.classList.contains("skalowany")), false);
    });
    await zmienRozmiar("E", 20, 0);
    sprawdz.equal((await pozycja()).width, 550, "kolejny resize działa po pointercancel");
    liczbaProb += 3;
    sprawdz.deepEqual(bledy, []);
    console.log(`OK: ${liczbaProb} scenariuszy resize: 8 kierunków, granice, pamięć, collapse/expand, rozdzielenie drag/resize, viewport, tabela i edytor`);
    console.log("OK: pozycja domyślna, Pointer Events, x/y, cztery krawędzie, zapis/odczyt, resize, kliknięcia, drag obu stanów, rozwinięcie przy krawędzi, kontrolki i mały viewport");
  } finally { await przegladarka.close(); }
})().catch(blad => { console.error(blad); process.exitCode = 1; });
