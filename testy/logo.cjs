"use strict";
const sprawdz = require("node:assert/strict");
const pliki = require("node:fs");
const sciezka = require("node:path");
const { chromium: silnik } = require(process.env.ASYSTENT_PLAYWRIGHT || "playwright");
const katalog = sciezka.resolve(__dirname, "..");
const profil = pliki.mkdtempSync(sciezka.join(__dirname, ".profil-logo-"));
const naglowek = '<header><a href="#start" id="odnośnik-logo"><span id="logo2" title="CRM SEMPER">SEMPER</span></a><nav><a href="#menu">Szkolenia</a><a href="#menu">Klienci</a></nav></header>';
// Model układu, nie kopia produkcyjnego CRM. Wszystkie odpowiedzi pochodzą z pamięci testu.
const dokument = `<!doctype html><html lang="pl"><meta charset="utf-8"><style>
body{margin:0;font:16px Arial;background:#f5f6f8}header{display:flex;align-items:center;justify-content:space-between;background:#273342;padding:10px 12px;height:64px;box-sizing:border-box}
#odnośnik-logo{display:block;width:min(430px,calc(100vw - 152px));flex:none}#logo2{display:block;height:44px;line-height:44px;color:white;font-size:32px;font-weight:bold}
nav{display:flex;gap:10px}nav a{color:white;font-size:12px}main{padding:16px}input{display:block;margin:8px 0}
</style>${naglowek}<main><h1>Lokalny test nagłówka CRM</h1><p>Model układu — bez połączenia z serwerem.</p><form><label>Nazwa<input id="pole-crm" value="Nie zmieniaj"></label><label>Data<input type="date" value="2026-10-19"></label><select><option>Bez zmian</option></select></form><div id="zawartosc"></div></main></html>`;
(async () => {
  let kontekst;
  const wyniki = [];
  const zalicz = (numer, opis) => { wyniki.push(numer); console.log(`PASS ${numer}: ${opis}`); };
  try {
    kontekst = await silnik.launchPersistentContext(profil, {
      executablePath: process.env.ASYSTENT_CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
      ignoreDefaultArgs: ["--disable-extensions"], args: ["--enable-unsafe-extension-debugging", "--disable-background-networking", "--disable-component-update", "--host-resolver-rules=MAP * ~NOTFOUND"]
    });
    const bledy = [];
    kontekst.on("page", karta => karta.on("pageerror", blad => bledy.push(blad.message)));
    await kontekst.route("https://**/*", trasa => trasa.fulfill({ contentType: "text/html", body: dokument }));
    await kontekst.addInitScript(() => {
      globalThis.zdarzeniaPol = 0;
      for (const typ of ["input", "change"]) document.addEventListener(typ, zdarzenie => {
        if (zdarzenie.target.closest("form")) zdarzeniaPol++;
      });
    });
    const sesja = await kontekst.browser().newBrowserCDPSession();
    const rozszerzenie = await sesja.send("Extensions.loadUnpacked", { path: katalog });
    const robotnik = kontekst.serviceWorkers()[0] || await kontekst.waitForEvent("serviceworker");
    const opcje = await kontekst.newPage();
    await opcje.goto(`chrome-extension://${rozszerzenie.id}/ustawienia.html`);
    await opcje.waitForFunction(() => !document.getElementById("wybory-logo").disabled);
    sprawdz.equal(await opcje.locator("#logo-nazwa").inputValue(), "UŻYTKOWNIK");
    const karta = await kontekst.newPage();
    await karta.setViewportSize({ width: 1100, height: 500 });
    await karta.goto("https://crm-semper.pl/cmr/wavepanel/");
    const oczekujNazwy = async (strona, tekst) => strona.waitForFunction(tekst => document.querySelector("#asystent-logo-crm .asystent-logo-crm-nazwa")?.textContent === `[${tekst}]`, tekst);
    await oczekujNazwy(karta, "UŻYTKOWNIK");
    zalicz(20, "F5: pominięte opcjonalne imię daje UŻYTKOWNIK na czystej instalacji");
    const ustawNazwe = async tekst => {
      await opcje.locator("#logo-nazwa").fill(tekst);
      await opcje.locator("#zapisz-logo").click();
    };
    await ustawNazwe("Kacper");
    await oczekujNazwy(karta, "KACPER");
    sprawdz.equal(await karta.locator("#logo2").count(), 1);
    sprawdz.equal(await karta.locator("#logo2").evaluate(wezel => getComputedStyle(wezel).opacity), "0");
    sprawdz.equal(await karta.locator("#logo2").getAttribute("title"), "CRM SEMPER");
    zalicz(1, "oryginalne #logo2 zachowane, wizualnie zastąpione");
    zalicz(2, "[KACPER]");
    await karta.screenshot({ path: sciezka.join(__dirname, "logo-kacper.png") });
    await ustawNazwe("Tomek");
    await oczekujNazwy(karta, "TOMEK");
    zalicz(3, "Tomek → [TOMEK], bez odświeżania");
    await karta.screenshot({ path: sciezka.join(__dirname, "logo-tomek.png") });
    await ustawNazwe("Paweł");
    await oczekujNazwy(karta, "PAWEŁ");
    zalicz(4, "Paweł → [PAWEŁ]");
    await ustawNazwe("ąćęłńóśźż");
    await oczekujNazwy(karta, "ĄĆĘŁŃÓŚŹŻ");
    zalicz(5, "polskie znaki");
    await ustawNazwe("  [[ Anna   Maria ]]  ");
    await oczekujNazwy(karta, "ANNA MARIA");
    zalicz(6, "spacje i wielokrotne nawiasy usunięte");
    await ustawNazwe("");
    await oczekujNazwy(karta, "UŻYTKOWNIK");
    zalicz(7, "pusta nazwa daje bezpieczny zamiennik");
    await ustawNazwe('<img src=x onerror="globalThis.wstrzyknieto=1">');
    await karta.waitForFunction(() => document.querySelector("#asystent-logo-crm .asystent-logo-crm-nazwa").textContent.includes("<IMG"));
    sprawdz.equal(await karta.locator("#asystent-logo-crm img").count(), 0);
    sprawdz.equal(await opcje.locator("#logo-podglad img").count(), 0);
    sprawdz.equal(await karta.evaluate(() => globalThis.wstrzyknieto), undefined);
    zalicz(8, "HTML jest tekstem w logo i podglądzie, kod nie wykonuje się");
    await ustawNazwe("Tomek");
    await oczekujNazwy(karta, "TOMEK");
    await opcje.locator("#logo-wlaczone").uncheck();
    await opcje.locator("#zapisz-logo").click();
    await karta.locator("#asystent-logo-crm").waitFor({ state: "detached" });
    sprawdz.equal(await karta.locator("#logo2").evaluate(wezel => getComputedStyle(wezel).opacity), "1");
    const geometria = async strona => strona.evaluate(() => ["logo2", "pole-crm"].map(id => {
      const { x, y, width, height } = document.getElementById(id).getBoundingClientRect();
      return { x, y, width, height };
    }).concat([{ wysokoscNaglowka: document.querySelector("header").getBoundingClientRect().height }]));
    const przed = await geometria(karta);
    await karta.screenshot({ path: sciezka.join(__dirname, "logo-oryginal.png") });
    zalicz(9, "wyłączenie odtwarza wygląd bez odświeżania");
    await opcje.locator("#logo-wlaczone").check();
    await opcje.locator("#zapisz-logo").click();
    await oczekujNazwy(karta, "TOMEK");
    sprawdz.deepEqual(await geometria(karta), przed, "Nagłówek i formularz zachowują geometrię");
    zalicz(10, "ponowne włączenie zachowuje nazwę");
    await karta.reload();
    await oczekujNazwy(karta, "TOMEK");
    zalicz(11, "odświeżenie zachowuje ustawienia");
    await karta.evaluate(() => {
      const miejsce = document.getElementById("zawartosc");
      for (let numer = 0; numer < 50; numer++) miejsce.replaceChildren(document.createElement("p"));
    });
    sprawdz.equal(await karta.locator("#asystent-logo-crm").count(), 1);
    zalicz(12, "zmiany widoku bez duplikatów");
    await karta.evaluate(naglowek => { document.querySelector("header").outerHTML = naglowek; }, naglowek);
    await oczekujNazwy(karta, "TOMEK");
    await karta.waitForFunction(() => document.getElementById("logo2").classList.contains("asystent-logo-crm-oryginal"));
    sprawdz.equal(await karta.locator("#asystent-logo-crm").count(), 1);
    zalicz(13, "odtworzenie po wymianie całego nagłówka");
    await karta.evaluate(() => {
      const naglowek = document.querySelector("header");
      naglowek.replaceWith(naglowek.cloneNode(true));
    });
    await oczekujNazwy(karta, "TOMEK");
    await karta.waitForFunction(() => document.querySelectorAll("#asystent-logo-crm").length === 1 && document.getElementById("logo2").classList.contains("asystent-logo-crm-oryginal"));
    console.log("PASS klonowanie nagłówka: brak skopiowanych nakładek i ukrytych pozostałości");
    await karta.evaluate(() => document.querySelector("header").remove());
    await karta.locator("#asystent-logo-crm").waitFor({ state: "detached" });
    await karta.evaluate(() => document.getElementById("zawartosc").append(document.createElement("p")));
    sprawdz.equal(await karta.locator("#asystent-crm-panel").count(), 1);
    zalicz(14, "brak logo nie zakłóca działania rozszerzenia");
    await karta.evaluate(naglowek => document.body.insertAdjacentHTML("afterbegin", naglowek), naglowek);
    await oczekujNazwy(karta, "TOMEK");
    // Faktyczne API panelu, nie drugi egzemplarz logiki personalizacji.
    await opcje.locator("#tryb-panelu").selectOption("plywajacy");
    await opcje.locator("#zapisz").click();
    await karta.reload();
    await oczekujNazwy(karta, "TOMEK");
    const panel = karta.locator("#asystent-crm-panel");
    await panel.waitFor({ state: "visible" });
    await panel.locator("summary").filter({ hasText: "Historia i ustawienia" }).click();
    await panel.locator("#tryb-panelu").selectOption("boczny");
    await panel.waitFor({ state: "hidden" });
    await oczekujNazwy(karta, "TOMEK");
    sprawdz.equal(await karta.locator("#asystent-logo-crm").count(), 1);
    zalicz(15, "przełączenie panelu pływającego na natywny boczny nie zmienia logo");
    const druga = await kontekst.newPage();
    await druga.goto("https://crm-semper.pl/cmr/wavepanel/klient.php");
    await oczekujNazwy(druga, "TOMEK");
    await ustawNazwe("Paweł");
    await oczekujNazwy(karta, "PAWEŁ");
    await oczekujNazwy(druga, "PAWEŁ");
    zalicz(16, "dwie karty otrzymują zmianę z chrome.storage.onChanged");
    const innePrzed = await robotnik.evaluate(() => chrome.storage.local.get("asystentUstawienia"));
    await ustawNazwe("Kacper");
    await oczekujNazwy(karta, "KACPER");
    sprawdz.deepEqual(await robotnik.evaluate(() => chrome.storage.local.get("asystentUstawienia")), innePrzed);
    zalicz(17, "zapis logo nie nadpisuje asystentUstawienia");
    sprawdz.deepEqual(await karta.locator("form input,form select").evaluateAll(pola => pola.map(pole => pole.value)), ["Nie zmieniaj", "2026-10-19", "Bez zmian"]);
    sprawdz.equal(await karta.evaluate(() => zdarzeniaPol), 0);
    zalicz(18, "wartości formularzy i liczba zdarzeń input/change bez zmian");
    await karta.bringToFront();
    await ustawNazwe("Aleksandra Maria Kowalska");
    await oczekujNazwy(karta, "ALEKSANDRA MARIA KOWALSK");
    for (const szerokosc of [1100, 480, 360]) {
      await karta.setViewportSize({ width: szerokosc, height: 500 });
      await karta.waitForFunction(() => {
        const oryginal = document.getElementById("logo2").getBoundingClientRect();
        const logo = document.getElementById("asystent-logo-crm").getBoundingClientRect();
        const menu = document.querySelector("nav").getBoundingClientRect();
        return Math.abs(oryginal.left - logo.left) < 1 && logo.right <= menu.left - 11 &&
          Math.abs(logo.width - Math.min(document.querySelector("#asystent-logo-crm > span").scrollWidth,
            menu.left - 12 - oryginal.left)) < 1;
      });
      const geometriaLogo = await karta.evaluate(() => {
        const logo = document.getElementById("asystent-logo-crm").getBoundingClientRect();
        const tresc = document.querySelector("#asystent-logo-crm > span").getBoundingClientRect();
        const menu = document.querySelector("nav").getBoundingClientRect();
        const nazwa = document.querySelector("#asystent-logo-crm .asystent-logo-crm-nazwa");
        return { miesciSie: tresc.right <= logo.right + 1 && tresc.bottom <= logo.bottom + 1 && tresc.top >= logo.top - 1,
          bezKolizji: logo.right <= menu.left, bezPrzewijania: document.documentElement.scrollWidth <= innerWidth,
          kolorNazwy: getComputedStyle(nazwa).color, kolorCRM: getComputedStyle(document.querySelector("#asystent-logo-crm .asystent-logo-crm-crm")).color };
      });
      sprawdz.deepEqual(geometriaLogo, { miesciSie: true, bezKolizji: true, bezPrzewijania: true, kolorNazwy: "rgb(154, 154, 154)", kolorCRM: "rgb(122, 187, 65)" });
      await karta.screenshot({ path: sciezka.join(__dirname, `logo-dluga-${szerokosc}.png`) });
    }
    await karta.locator("#logo2").click({ force: true });
    sprawdz.match(karta.url(), /#start$/);
    await opcje.setViewportSize({ width: 800, height: 1000 });
    await opcje.locator('[aria-labelledby="tytul-personalizacji"]').screenshot({ path: sciezka.join(__dirname, "logo-ustawienia.png") });
    await opcje.setViewportSize({ width: 360, height: 800 });
    sprawdz.equal(await opcje.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await opcje.locator('[aria-labelledby="tytul-personalizacji"]').screenshot({ path: sciezka.join(__dirname, "logo-ustawienia-360.png") });
    console.log("PASS wizualny modelu: 1100/480/360 px, geometria, kolory, cała nazwa, kliknięcie logo; zapisano zrzuty");
    await druga.evaluate(() => {
      const stary = document.createElement("div"); stary.id = "kacper-crm-logo"; stary.textContent = "Stary skrypt";
      document.getElementById("logo2").replaceWith(stary);
      globalThis.mutacje = 0;
      new MutationObserver(zmiany => { mutacje += zmiany.length; }).observe(document.querySelector("header"), { childList: true, subtree: true, attributes: true });
    });
    await druga.locator("#asystent-logo-crm").waitFor({ state: "detached" });
    const mutacje = await druga.evaluate(() => globalThis.mutacje);
    await ustawNazwe("Tomek");
    await oczekujNazwy(karta, "TOMEK");
    await druga.waitForTimeout(150);
    sprawdz.equal(await druga.evaluate(() => globalThis.mutacje), mutacje);
    sprawdz.equal(await druga.locator("#kacper-crm-logo").textContent(), "Stary skrypt");
    zalicz(19, "stary userscript zachowany, brak ponowień i pętli mimo kolejnej zmiany ustawień");
    // Migracja bez zapisywania domyślnych danych na istniejącej instalacji.
    await robotnik.evaluate(() => chrome.storage.local.remove("asystentLogoCRM"));
    await karta.reload();
    await oczekujNazwy(karta, "KACPER");
    sprawdz.deepEqual(await robotnik.evaluate(() => chrome.storage.local.get("asystentLogoCRM")), {});
    console.log("PASS migracja: brak klucza → KACPER, bez nadpisywania pamięci");
    // Odtworzenie struktury i wymiarów odczytanych z już załadowanej karty CRM.
    const obrazLogo = "data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="185" height="37"><text x="0" y="28" fill="white" font-size="28">SEMPER</text></svg>');
    const naglowekObrazka = `<header class="top"><div class="logo"><a href="#start" id="odnośnik-logo"><img id="logo2" src="${obrazLogo}" alt="Strona główna"></a></div><div class="lista"><nav><a href="#menu">Szkolenia</a><a href="#menu">Klienci</a></nav></div><div class="clear"></div></header>`;
    const ukladObrazka = dokument.replace(naglowek, naglowekObrazka).replace("</style>", `
header.top{display:block;height:auto;margin:10px 10px 0;padding:0;width:calc(100% - 20px)}
.logo{float:left;margin:10px 5px 10px 10px}.lista{float:right;margin:10px}.clear{clear:both}
#odnośnik-logo{display:inline;width:auto}#logo2{float:left;position:relative;top:1px;width:185px;height:37px;margin:0 0 0 5px}
</style>`);
    await kontekst.route("**/logo-img.php", trasa => trasa.fulfill({ contentType: "text/html", body: ukladObrazka }));
    const obrazek = await kontekst.newPage();
    await obrazek.setViewportSize({ width: 1100, height: 500 });
    await obrazek.goto("https://crm-semper.pl/cmr/wavepanel/logo-img.php");
    await oczekujNazwy(obrazek, "KACPER");
    const porownajObszary = async () => obrazek.waitForFunction(() => {
      const oryginal = document.getElementById("logo2").getBoundingClientRect();
      const logo = document.getElementById("asystent-logo-crm").getBoundingClientRect();
      const naglowek = document.querySelector("header").getBoundingClientRect();
      return Math.abs(oryginal.x - logo.x) < 1 && logo.width > oryginal.width &&
        Math.abs(logo.height - 50) < 1 && logo.top >= naglowek.top && logo.bottom <= naglowek.bottom &&
        getComputedStyle(document.querySelector("#asystent-logo-crm > span")).transform === "matrix(1, 0, 0, 1, 0, 0)";
    });
    await porownajObszary();
    const stanNaglowka = await geometria(obrazek);
    await obrazek.screenshot({ path: sciezka.join(__dirname, "logo-uklad-crm.png") });
    await robotnik.evaluate(() => chrome.storage.local.set({ asystentLogoCRM: { wlaczone: false, wyswietlanaNazwa: "KACPER" } }));
    await obrazek.locator("#asystent-logo-crm").waitFor({ state: "detached" });
    sprawdz.deepEqual(await geometria(obrazek), stanNaglowka, "Powiększenie nie przesuwa nagłówka ani formularza CRM");
    await robotnik.evaluate(() => chrome.storage.local.set({ asystentLogoCRM: { wlaczone: true, wyswietlanaNazwa: "KACPER" } }));
    await oczekujNazwy(obrazek, "KACPER");
    await porownajObszary();
    await obrazek.evaluate(() => { document.querySelector(".lista").style.width = "850px"; });
    await obrazek.waitForFunction(() => document.getElementById("asystent-logo-crm").getBoundingClientRect().right <= document.querySelector(".lista").getBoundingClientRect().left - 11);
    await obrazek.evaluate(() => { document.querySelector(".lista").style.width = ""; });
    await porownajObszary();
    await obrazek.evaluate(() => {
      const kontener = document.createElement("div"); kontener.style.cssText = "position:relative;border:3px solid;padding:7px;margin:9px";
      document.querySelector("header").before(kontener); kontener.append(document.querySelector("header"));
    });
    await porownajObszary();
    await obrazek.evaluate(() => { document.querySelector("main").style.height = "1500px"; scrollTo(0, 40); });
    await porownajObszary();
    console.log("PASS układ CRM: pełny rozmiar 48/28/36 px w nagłówku ze starym obrazem 185×37 px, bez przesunięcia formularza; zmiana szerokości sąsiednich kontrolek, pozycjonowany przodek i scroll");
    const logowanie = await kontekst.newPage();
    await kontekst.route("**/logowanie.php", trasa => trasa.fulfill({ contentType: "text/html", body: dokument.replace('<form>', '<form><input type="password">') }));
    await logowanie.goto("https://crm-semper.pl/cmr/wavepanel/logowanie.php");
    sprawdz.equal(await logowanie.locator("#asystent-logo-crm").count(), 0);
    const poza = await kontekst.newPage();
    await poza.goto("https://crm-semper.pl/poza-zakresem/");
    sprawdz.equal(await poza.locator("#asystent-logo-crm").count(), 0);
    sprawdz.deepEqual(bledy, []);
    sprawdz.equal(new Set(wyniki).size, 20);
    console.log("PASS 20/20 scenariuszy logo; MV3 w lokalnym Chrome, bez sieci. Wygląd modułu w roboczych kartach CRM wymaga końcowego potwierdzenia.");
  } finally {
    await kontekst?.close();
    // Usuwamy wyłącznie profil utworzony przez ten test wewnątrz katalogu testów.
    if (sciezka.resolve(profil).startsWith(sciezka.resolve(__dirname) + sciezka.sep + ".profil-logo-")) pliki.rmSync(profil, { recursive: true, force: true });
  }
})().catch(blad => { console.error(blad); process.exitCode = 1; });
