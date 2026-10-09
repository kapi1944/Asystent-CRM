"use strict";
const sprawdz = require("node:assert/strict");
const sciezka = require("node:path");
const { chromium: silnik } = require(process.env.ASYSTENT_PLAYWRIGHT || "playwright");
(async () => {
  const przegladarka = await silnik.launch({ executablePath: process.env.ASYSTENT_CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
    args: ["--disable-background-networking", "--disable-component-update", "--host-resolver-rules=MAP * ~NOTFOUND"] });
  try {
    const strona = await przegladarka.newPage();
    await strona.route("**/*", trasa => trasa.abort());
    await strona.setContent('<input id="lokalny-klient"><style>.ui-autocomplete {width:380px !important}</style>');
    for (const plik of ["biblioteki/jquery.js", "biblioteki/jquery-ui.js", "../wybor-klienta.js"]) await strona.addScriptTag({ path: sciezka.join(__dirname, plik) });
    for (const plik of ["biblioteki/jquery-ui.css", "../wybor-klienta.css"]) await strona.addStyleTag({ path: sciezka.join(__dirname, plik) });
    await strona.evaluate(() => {
      globalThis.odczyty = 0;
      globalThis.wybrany = null;
      globalThis.wyniki = [
        { label: "KGHM Polska Miedź S.A.", identyfikator: "1", nip: "692-000-00-13" },
        { label: "KGHM Polska Miedź S.A.", identyfikator: "2" },
        { label: "KGHM Polska Miedź S.A. Huta Miedzi Głogów ".repeat(8), identyfikator: "3", nip: null },
        { label: "KGHM Polska Miedź S.A.", identyfikator: "2" }
      ];
      globalThis.podlaczLokalnie = pole => {
        jQuery(pole).autocomplete({ minLength: 0, source: (zapytanie, odpowiedz) => odpowiedz(wyniki), select: (zdarzenie, dane) => { wybrany = dane.item.identyfikator; } });
        asystentWyborKlienta.podlacz({ pole, biblioteka: jQuery,
          odczytajRekord: pozycja => ({ identyfikator: pozycja.identyfikator, nazwa: pozycja.label, nip: pozycja.nip }),
          pobierzNip: async () => { odczyty++; await new Promise(rozwiaz => setTimeout(rozwiaz, 20)); return "692 000 00 21"; } });
      };
      podlaczLokalnie(document.querySelector("input"));
    });
    const otworz = () => strona.evaluate(() => jQuery("input").autocomplete("search", ""));
    await otworz();
    await strona.waitForFunction(() => document.querySelectorAll(".asystent-klient-nip")[1]?.textContent === "6920000021");
    sprawdz.deepEqual(await strona.locator(".asystent-klient-nip").allTextContents(), ["6920000013", "6920000021", "", "6920000021"]);
    sprawdz.equal(await strona.evaluate(() => odczyty), 1);
    sprawdz.equal(await strona.evaluate(() => asystentWyborKlienta.normalizujNip("6920000013")), "6920000013");
    const uklad = await strona.locator(".asystent-klient-wiersz").evaluateAll(wiersze => wiersze.map(wiersz => {
      const nazwa = wiersz.querySelector(".asystent-klient-nazwa");
      const nip = wiersz.querySelector(".asystent-klient-nip");
      return { prawa: nip.getBoundingClientRect().right, szerokosc: nip.clientWidth, pelna: nip.scrollWidth <= nip.clientWidth,
        siatka: getComputedStyle(wiersz).display, wyrownanie: getComputedStyle(nip).textAlign, ucieta: nazwa.scrollWidth > nazwa.clientWidth, tytul: nazwa.title };
    }));
    sprawdz.ok(uklad.every(wiersz => wiersz.prawa === uklad[0].prawa && wiersz.pelna && wiersz.szerokosc > 0 && wiersz.siatka === "grid" && wiersz.wyrownanie === "right"));
    sprawdz.ok(uklad[2].ucieta && uklad[2].tytul.length > 100);
    await strona.locator(".asystent-klient-nip").nth(0).hover();
    await strona.locator(".asystent-klient-nip").nth(1).hover();
    sprawdz.equal(await strona.locator(".ui-state-active").count(), 1);
    await strona.locator(".asystent-klient-nip").nth(1).click();
    sprawdz.equal(await strona.evaluate(() => wybrany), "2");
    await otworz();
    await strona.locator("input").focus();
    await strona.keyboard.press("ArrowDown");
    await strona.keyboard.press("ArrowDown");
    await strona.keyboard.press("ArrowUp");
    await strona.keyboard.press("Enter");
    sprawdz.equal(await strona.evaluate(() => wybrany), "1");
    await strona.locator("input").fill("KGHM");
    await strona.waitForFunction(() => jQuery("input").autocomplete("widget").is(":visible"));
    await strona.evaluate(() => { wyniki = [wyniki[1]]; });
    await otworz();
    await strona.waitForFunction(() => document.querySelector(".asystent-klient-nip")?.textContent === "6920000021");
    await strona.evaluate(() => {
      document.body.append(document.createElement("div"));
      asystentWyborKlienta.podlacz({ pole: document.querySelector("input"), biblioteka: jQuery, odczytajRekord: pozycja => pozycja });
      jQuery("input").trigger("autocompleteopen").trigger("autocompleteopen");
    });
    sprawdz.equal(await strona.locator(".asystent-klient-nip").count(), 1);
    sprawdz.equal(await strona.evaluate(() => odczyty), 1);
    await strona.evaluate(() => {
      jQuery("input").autocomplete("destroy");
      document.querySelector("input").replaceWith(document.createElement("input"));
      podlaczLokalnie(document.querySelector("input"));
    });
    await otworz();
    await strona.waitForFunction(() => document.querySelector(".asystent-klient-nip")?.textContent === "6920000021");
    sprawdz.equal(await strona.evaluate(() => odczyty), 1);
    console.log("OK: nazwa/NIP, normalizacja, kolumny, brak NIP, długa nazwa, podobne nazwy, renderowanie, idempotencja, cache/deduplikacja, kliknięcie NIP, klawiatura, ponowne otwarcie i wymiana formularza.");
  } finally { await przegladarka.close(); }
})().catch(blad => { console.error(blad); process.exitCode = 1; });
