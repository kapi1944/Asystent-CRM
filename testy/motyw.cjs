"use strict";
const sprawdz = require("node:assert/strict");
const pliki = require("node:fs");
const sciezka = require("node:path");
const { chromium: silnik } = require(process.env.ASYSTENT_PLAYWRIGHT || "playwright");
const katalog = sciezka.resolve(__dirname, "..");
const profil = pliki.mkdtempSync(sciezka.join(__dirname, ".profil-motywu-"));
const adresCRM = "https://crm-semper.pl/cmr/wavepanel/";
const przypadki = [
  ["index.php", "Strona główna"], ["szko.php", "Lista szkoleń"], ["szko.php?id=1", "Szczegóły szkolenia"],
  ["terminy.php", "Lista terminów"], ["uczestnicy.php", "Lista uczestników"],
  ["uczestnik_dodaj.php", "Dodaj uczestnika"], ["szko_term_adm.php", "Edytuj termin"],
  ["klienci.php", "Lista klientów"], ["kalendarz.php", "Kalendarz"], ["wybor.php", "Wybór Chosen"]
];
// Model testowy ze znanych selektorów, nie kopia ani potwierdzenie struktury produkcji.
function modelStrony(tytul) {
  return `<!doctype html><html lang="pl"><meta charset="utf-8"><style>
  body{margin:0;font:14px Arial;background:white;color:#222;min-height:1800px}
  .top{padding:20px;background:#eef0ee}.main{padding:18px;max-width:820px}.menu{padding:12px;background:#ddd}
  .menu a{margin-right:24px}.lista,.lista2{border-collapse:collapse;width:100%;background:white}
  td,th{padding:8px;border:1px solid #bbb;text-align:left}th{background:#ddd}
  input,select,textarea,button{padding:6px;border:1px solid #888}input,textarea{background:white;color:black}
  form{margin:20px 0}label{display:block;margin:12px 0}textarea{vertical-align:top}
  .chosen-container{display:inline-block;min-width:250px}.chosen-single,.chosen-choices,.chosen-drop{display:block;background:white;color:#333;border:1px solid #aaa;padding:8px}
  .chosen-results{list-style:none;padding:0;margin:0}.chosen-results li{padding:7px}.highlighted{background:#3875d7;color:white}
  .chosen-drop[hidden]{display:none}.info_green2{padding:12px;background:#dfd;color:#143}
  </style><link rel="stylesheet" href="${adresCRM}lokalne/jquery-ui.css">
  <div class="body"><div class="top"><b>CRM SEMPER</b></div><nav class="menu main_menu" id="menu23"><a href="#">Start</a><a href="#">Szkolenia</a><a href="#">Terminy</a><a href="#">Klienci</a></nav>
  <main class="main"><h1>${tytul}</h1><p>Lokalny model testowy · dane przykładowe</p>
  <table class="lista"><thead><tr><th>Szkolenie / uczestnik</th><th>Termin</th><th>Status</th></tr></thead><tbody>
  <tr><td>Komunikacja w zespole</td><td>12.11.2026</td><td>Nowy</td></tr>
  <tr><td>Anna Nowak</td><td>13.11.2026</td><td>Nowy</td></tr>
  <tr style="background:#ffe080"><td id="opiekun"><a href="#">Opiekun: Iza</a></td><td>14.11.2026</td><td>Wymaga kontaktu</td></tr>
  <tr class="asystent-crm-zgodny" style="background:#e2f5e9"><td>Sukces</td><td>15.11.2026</td><td>Potwierdzone</td></tr>
  <tr class="asystent-crm-weryfikacja" style="background:#fff0d5"><td>Ostrzeżenie</td><td>16.11.2026</td><td>Sprawdź</td></tr>
  <tr class="asystent-crm-brak" style="background:#ffe4e4"><td>Błąd</td><td>17.11.2026</td><td>Brak</td></tr>
  <tr><td style="background-color:rgb(255,255,255);color:#222">Neutralne tło inline</td><td bgcolor="FFFFFF">Starszy HTML</td><td>Bez zmian danych</td></tr>
  </tbody></table>
  <form><label>Imię <input id="imie" value="Niezapisana wartość" required></label><label>Uwagi <textarea id="uwagi">Niezapisane uwagi</textarea></label>
  <label>Termin <input id="data" autocomplete="off"></label><label><input id="wybrany" type="checkbox" checked> Zaznaczenie</label>
  <select id="wybor" multiple><option selected>Opcja 1</option><option>Opcja 2</option></select><input disabled value="Nieaktywne"><input aria-invalid="true" value="Błąd walidacji">
  <button type="button" class="btn_ok4">Przycisk CRM</button></form>
  <details id="menu-otwarte" open><summary>Otwarte menu</summary>Widoczna treść</details>
  <div class="chosen-container chosen-container-single"><a class="chosen-single" id="otworz-chosen" href="#">Wybrany klient <div><b></b></div></a>
  <div class="chosen-drop" id="lista-chosen"><div class="chosen-search"><input id="szukaj-chosen" value="Anna"></div><ul class="chosen-results"><li class="active-result highlighted">Anna Nowak</li><li class="active-result">Jan Kowalski</li><li class="disabled-result">Niedostępny</li></ul></div></div>
  <p class="info_green2">Potwierdzenie — dane zachowane</p><div class="uwagi_pop" id="ajax">Komunikat AJAX</div></main></div>
  <iframe id="wiadomosc" srcdoc="<body style='background:white;color:black'><p>Treść e-maila</p></body>"></iframe>
  <script src="${adresCRM}lokalne/jquery.js"></script><script src="${adresCRM}lokalne/jquery-ui.js"></script>
  <script>jQuery('#data').datepicker({dateFormat:'yy-mm-dd'});document.querySelector('form').addEventListener('submit',zdarzenie=>{zdarzenie.preventDefault();throw Error('Niedozwolony zapis CRM')});
  document.getElementById('otworz-chosen').addEventListener('click',zdarzenie=>{zdarzenie.preventDefault();const lista=document.getElementById('lista-chosen');lista.hidden=!lista.hidden});</script></html>`;
}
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
  const opcjePrzegladarki = {
    executablePath: process.env.ASYSTENT_CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
    ignoreDefaultArgs: ["--disable-extensions"],
    args: ["--enable-unsafe-extension-debugging", "--disable-background-networking", "--disable-component-update", "--host-resolver-rules=MAP * ~NOTFOUND"]
  };
  try {
    kontekst = await silnik.launchPersistentContext(profil, opcjePrzegladarki);
    const bledy = [];
    const zadaniaZapisu = [];
    kontekst.on("page", strona => strona.on("pageerror", blad => bledy.push(blad.message)));
    const obsluzTrase = async trasa => {
      const adres = new URL(trasa.request().url());
      if (trasa.request().method() !== "GET") zadaniaZapisu.push(trasa.request().method());
      if (adres.pathname.includes("/lokalne/")) {
        const nazwa = sciezka.basename(adres.pathname);
        const plik = sciezka.join(__dirname, "biblioteki", nazwa);
        if (!pliki.existsSync(plik)) return trasa.abort();
        return trasa.fulfill({ path: plik, contentType: nazwa.endsWith("css") ? "text/css" : "text/javascript" });
      }
      const przypadek = przypadki.find(([sciezkaStrony]) => adres.href.endsWith(sciezkaStrony));
      const dokument = adres.pathname.endsWith("dokument.php");
      return trasa.fulfill({ contentType: "text/html", body: dokument ? '<!doctype html><body style="background:white;color:black">Dyplom</body>' : modelStrony(przypadek?.[1] || "CRM SEMPER") });
    };
    await kontekst.route("https://**/*", obsluzTrase);
    const sesja = await kontekst.browser().newBrowserCDPSession();
    const rozszerzenie = await sesja.send("Extensions.loadUnpacked", { path: katalog });
    const robotnik = kontekst.serviceWorkers()[0] || await kontekst.waitForEvent("serviceworker");
    await robotnik.evaluate(async () => {
      for (let proba = 0; proba < 100 && !(await chrome.storage.local.get("asystentUstawienia")).asystentUstawienia; proba++) await new Promise(rozwiaz => setTimeout(rozwiaz, 20));
      await chrome.storage.local.set({ asystentUstawienia: { trybPanelu: "plywajacy" } });
    });
    const strona = await kontekst.newPage();
    await strona.setViewportSize({ width: 1440, height: 1100 });
    await strona.goto(adresCRM + "szko.php");
    const panel = strona.locator("#asystent-crm-panel");
    await panel.locator("#przelacz-motyw").waitFor();
    sprawdz.equal(await strona.locator("html").getAttribute("data-asystent-crm-motyw"), null, "Domyślnie oryginalny CRM");
    const opcje = await kontekst.newPage();
    await opcje.goto(`chrome-extension://${rozszerzenie.id}/ustawienia.html`);
    await opcje.waitForFunction(() => !document.getElementById("wybory-motywu").disabled);
    sprawdz.equal(await opcje.locator("#motyw-crm").inputValue(), "oryginalny");
    const koloryDruku = () => strona.locator("body").evaluate(element => [getComputedStyle(element).backgroundColor, getComputedStyle(element).color]);
    await strona.emulateMedia({ media: "print" });
    const oryginalnyDruk = await koloryDruku();
    await strona.emulateMedia({ media: "screen" });
    await strona.locator("#imie").fill("Wartość pozostaje po przełączeniu");
    await panel.locator("#faktyczna").fill("Anna Nowak\nJan Kowalski");
    await panel.locator("#kolejnosc").selectOption("imie-nazwisko");
    await panel.locator("#analizuj-liste").click();
    const podglad = await panel.locator("#podglad-importu").evaluateHandle(element => ({ wezly: [...element.querySelectorAll("*")], wartosci: [...element.querySelectorAll("input")].map(pole => pole.value) }));
    await strona.locator("#data").click();
    await strona.locator("#ui-datepicker-div").waitFor({ state: "visible" });
    const odcisk = () => strona.evaluate(() => ({
      wartosc: document.getElementById("imie").value, uwagi: document.getElementById("uwagi").value,
      wybor: [...document.getElementById("wybor").selectedOptions].map(opcja => opcja.value),
      zaznaczenie: document.getElementById("wybrany").checked, menu: document.getElementById("menu-otwarte").open,
      lista: document.getElementById("lista-chosen").hidden, przewiniecie: scrollY,
      kalendarz: getComputedStyle(document.getElementById("ui-datepicker-div")).display,
      komorki: [...document.querySelectorAll(".lista td")].map(element => { const prostokat = element.getBoundingClientRect(); return [prostokat.width, prostokat.height]; })
    }));
    const stanPrzed = await odcisk();
    await strona.screenshot({ path: sciezka.join(__dirname, "motyw-A-1440.png") });
    await panel.locator("#przelacz-motyw").click();
    await strona.waitForFunction(() => document.documentElement.dataset.asystentCrmMotyw === "dark-emerald");
    sprawdz.deepEqual(await odcisk(), stanPrzed, "Formularz, menu, Chosen, kalendarz, geometria i przewijanie zachowane");
    sprawdz.equal(await panel.locator("#podglad-importu").evaluate((element, podglad) => {
      const wezly = [...element.querySelectorAll("*")];
      return wezly.length === podglad.wezly.length && wezly.every((wezel, indeks) => wezel === podglad.wezly[indeks]) &&
        JSON.stringify([...element.querySelectorAll("input")].map(pole => pole.value)) === JSON.stringify(podglad.wartosci);
    }, podglad), true, "Te same węzły i wartości analizy");
    sprawdz.equal(await panel.getAttribute("data-asystent-panel-motyw"), "dark-emerald");
    await strona.waitForFunction(() => getComputedStyle(document.getElementById("asystent-crm-panel").shadowRoot.getElementById("przygotuj-import")).backgroundColor === "rgb(40, 45, 49)");
    for (const selektor of ["#przygotuj-import", "#zamien-wszystkie", "#faktyczna", "#analizuj-liste"]) {
      const kolory = await panel.locator(selektor).evaluate(element => { const styl = getComputedStyle(element); return [styl.color, styl.backgroundColor]; });
      sprawdz.ok(kontrast(...kolory) >= 4.5, `Kontrast panelu ${selektor}: ${kolory}`);
    }
    await panel.locator("#analizuj-liste").hover();
    await strona.waitForFunction(() => getComputedStyle(document.getElementById("asystent-crm-panel").shadowRoot.getElementById("analizuj-liste")).backgroundColor === "rgb(36, 88, 62)");
    await panel.locator("#widok").hover();
    await opcje.waitForFunction(() => document.getElementById("motyw-crm").value === "dark-emerald");
    await strona.screenshot({ path: sciezka.join(__dirname, "motyw-B-1440.png") });
    for (const selektor of [".main", ".info_green2", "#imie", ".chosen-single", ".chosen-results .highlighted", ".ui-datepicker-calendar td a", ".ui-datepicker-calendar th"]) {
      const kolory = await strona.locator(selektor).first().evaluate(element => {
        const styl = getComputedStyle(element);
        return [styl.color, styl.backgroundColor];
      });
      sprawdz.ok(kontrast(...kolory) >= 4.5, `Kontrast tekstu >=4.5 ${selektor}: ${kolory}`);
    }
    for (const klasa of ["zgodny", "weryfikacja", "brak"]) {
      const kolory = await strona.evaluate(klasa => {
        const tabela = document.createElement("table"); const wiersz = tabela.insertRow(); const komorka = wiersz.insertCell();
        wiersz.className = "asystent-crm-" + klasa; komorka.textContent = "Status"; document.body.append(tabela);
        const styl = getComputedStyle(komorka); const wynik = [styl.color, styl.backgroundColor]; tabela.remove(); return wynik;
      }, klasa);
      sprawdz.ok(kontrast(...kolory) >= 4.5, `Kontrast statusu ${klasa}`);
    }
    const obramowanie = await strona.locator("#imie").evaluate(element => { const styl = getComputedStyle(element); return [styl.borderTopColor, styl.backgroundColor]; });
    sprawdz.ok(kontrast(...obramowanie) >= 3, "Kontrast granicy kontrolki >=3");
    await opcje.locator("#kalendarz-klasyczny").check();
    await opcje.locator("#zapisz-kalendarz").click();
    await strona.waitForFunction(() => !jQuery.data(document.getElementById("data"), "asystentKalendarz"));
    await strona.locator("#imie").focus();
    await strona.locator("#data").click();
    await strona.locator("#ui-datepicker-div").waitFor({ state: "visible" });
    sprawdz.equal(await strona.locator("#ui-datepicker-div").evaluate(element => getComputedStyle(element).backgroundColor), "rgb(40, 45, 49)", "Ciemny kalendarz klasyczny");
    await opcje.locator("#kalendarz-ulepszony").check();
    await opcje.locator("#zapisz-kalendarz").click();
    const tloOpiekuna = await strona.locator("#opiekun").evaluate(element => getComputedStyle(element.parentElement).backgroundColor);
    sprawdz.equal(tloOpiekuna, "rgb(255, 224, 128)");
    const koloryOpiekuna = await strona.locator("#opiekun a").evaluate(element => getComputedStyle(element).color);
    sprawdz.ok(kontrast(koloryOpiekuna, tloOpiekuna) >= 4.5);
    await strona.evaluate(() => {
      const element = document.createElement("div"); element.className = "uwagi_pop"; element.id = "nowy-ajax";
      element.style.backgroundColor = "white"; element.textContent = "Dynamiczny komunikat"; document.querySelector(".main").append(element);
    });
    await strona.waitForFunction(() => getComputedStyle(document.getElementById("nowy-ajax")).backgroundColor === "rgb(40, 45, 49)");
    await strona.locator("#nowy-ajax").evaluate(element => { element.style.backgroundColor = "#ffe080"; });
    await strona.waitForFunction(() => document.getElementById("nowy-ajax").dataset.asystentMotywTlo === "funkcyjne");
    for (const kolor of ["yellow", "rgb(170, 102, 0)", "navy"]) {
      await strona.locator("#nowy-ajax").evaluate((element, kolor) => { element.style.backgroundColor = kolor; }, kolor);
      const kolory = await strona.locator("#nowy-ajax").evaluate(element => new Promise(rozwiaz => requestAnimationFrame(() => {
        const styl = getComputedStyle(element); rozwiaz([styl.color, styl.backgroundColor]);
      })));
      sprawdz.ok(kontrast(...kolory) >= 4.5, `Kontrast tła funkcyjnego ${kolor}`);
    }
    sprawdz.equal(await strona.frameLocator("iframe#wiadomosc").locator("body").evaluate(element => getComputedStyle(element).backgroundColor), "rgb(255, 255, 255)");
    await strona.emulateMedia({ media: "print" });
    sprawdz.deepEqual(await koloryDruku(), oryginalnyDruk);
    await strona.emulateMedia({ media: "screen" });
    const druga = await kontekst.newPage();
    await druga.goto(adresCRM + "klienci.php");
    await druga.waitForFunction(() => document.documentElement.dataset.asystentCrmMotyw === "dark-emerald");
    await opcje.locator("#motyw-panelu").selectOption("jasny");
    await strona.waitForFunction(() => !document.getElementById("asystent-crm-panel").hasAttribute("data-asystent-panel-motyw"));
    sprawdz.equal(await strona.locator("html").getAttribute("data-asystent-crm-motyw"), "dark-emerald");
    await opcje.locator("#motyw-crm").selectOption("oryginalny");
    await strona.locator("#data").press("Escape");
    await strona.locator("#imie").focus();
    await strona.locator("#imie").evaluate(element => { element.setSelectionRange(2, 9); scrollTo(0, 250); });
    const zaznaczeniePrzed = await strona.locator("#imie").evaluate(element => [element.selectionStart, element.selectionEnd, document.activeElement === element, scrollY]);
    await panel.locator("#przelacz-motyw").click();
    sprawdz.deepEqual(await strona.locator("#imie").evaluate(element => [element.selectionStart, element.selectionEnd, document.activeElement === element, scrollY]), zaznaczeniePrzed, "Zaznaczenie, fokus i przewinięcie pozostają");
    await opcje.locator("#motyw-crm").selectOption("oryginalny");
    await druga.waitForFunction(() => !document.documentElement.hasAttribute("data-asystent-crm-motyw"));
    await strona.waitForFunction(() => !document.documentElement.hasAttribute("data-asystent-crm-motyw"));
    sprawdz.equal(await strona.locator("#imie").inputValue(), "Wartość pozostaje po przełączeniu");
    sprawdz.equal(await strona.locator("#imie").evaluate(element => getComputedStyle(element).backgroundColor), "rgb(255, 255, 255)");
    await opcje.locator("#motyw-panelu").selectOption("dark-emerald");
    await strona.waitForFunction(() => document.getElementById("asystent-crm-panel").dataset.asystentPanelMotyw === "dark-emerald");
    await opcje.locator("#motyw-crm").selectOption("automatyczny");
    await strona.emulateMedia({ colorScheme: "dark" });
    await strona.waitForFunction(() => document.documentElement.dataset.asystentCrmMotyw === "dark-emerald");
    await strona.emulateMedia({ colorScheme: "light" });
    await strona.waitForFunction(() => !document.documentElement.hasAttribute("data-asystent-crm-motyw"));
    await opcje.locator("#motyw-crm").selectOption("dark-emerald");
    await opcje.locator("#motyw-panelu").selectOption("dopasuj");
    for (const [adres, tytul] of przypadki) {
      await druga.goto(adresCRM + adres);
      await druga.waitForFunction(() => document.documentElement.dataset.asystentCrmMotyw === "dark-emerald");
      sprawdz.equal(await druga.locator("h1").textContent(), tytul);
    }
    await druga.goto(adresCRM + "dokument.php");
    sprawdz.equal(await druga.locator("html").getAttribute("data-asystent-crm-motyw"), null, "Dokument bez powłoki");
    await druga.goto(adresCRM + "druk_dyplom.php");
    sprawdz.equal(await druga.locator("html").getAttribute("data-asystent-crm-motyw"), null, "Adres wydruku z powłoką");
    await strona.reload();
    await strona.waitForFunction(() => document.documentElement.dataset.asystentCrmMotyw === "dark-emerald");
    await strona.setViewportSize({ width: 760, height: 1000 });
    await strona.screenshot({ path: sciezka.join(__dirname, "motyw-B-760.png") });
    await opcje.locator("#motyw-crm").selectOption("oryginalny");
    await strona.waitForFunction(() => !document.documentElement.hasAttribute("data-asystent-crm-motyw"));
    await strona.screenshot({ path: sciezka.join(__dirname, "motyw-A-760.png") });
    await strona.bringToFront();
    await panel.locator("#otworz-boczny-szybko").click();
    let cel;
    for (let proba = 0; proba < 60 && !cel; proba++) {
      cel = (await sesja.send("Target.getTargets")).targetInfos.find(cel => cel.url === `chrome-extension://${rozszerzenie.id}/sidepanel.html`);
      if (!cel) await new Promise(rozwiaz => setTimeout(rozwiaz, 100));
    }
    sprawdz.ok(cel, "Natywny panel boczny Chrome");
    const { sessionId: identyfikatorSesji } = await sesja.send("Target.attachToTarget", { targetId: cel.targetId, flatten: false });
    let numer = 0;
    const oczekujace = new Map();
    sesja.on("Target.receivedMessageFromTarget", zdarzenie => {
      if (zdarzenie.sessionId !== identyfikatorSesji) return;
      const wynik = JSON.parse(zdarzenie.message); const wywolanie = oczekujace.get(wynik.id);
      if (wywolanie) { oczekujace.delete(wynik.id); wynik.error ? wywolanie.odrzuc(new Error(wynik.error.message)) : wywolanie.rozwiaz(wynik.result); }
    });
    const wywolaj = (metoda, parametry) => new Promise((rozwiaz, odrzuc) => {
      const identyfikator = ++numer; oczekujace.set(identyfikator, { rozwiaz, odrzuc });
      sesja.send("Target.sendMessageToTarget", { sessionId: identyfikatorSesji, message: JSON.stringify({ id: identyfikator, method: metoda, params: parametry }) }).catch(odrzuc);
    });
    const ocen = async wyrazenie => {
      const wynik = await wywolaj("Runtime.evaluate", { expression: wyrazenie, returnByValue: true, awaitPromise: true });
      if (wynik.exceptionDetails) throw new Error(wynik.exceptionDetails.text);
      return wynik.result.value;
    };
    const czekaj = async wyrazenie => {
      for (let proba = 0; proba < 80; proba++) {
        if (await ocen(wyrazenie)) return;
        await new Promise(rozwiaz => setTimeout(rozwiaz, 100));
      }
      throw new Error("Warunek natywnego panelu: " + wyrazenie);
    };
    await czekaj('document.getElementById("widok")?.inert === false');
    await ocen('document.getElementById("przelacz-motyw").click()');
    await czekaj('document.documentElement.dataset.asystentPanelMotyw === "dark-emerald"');
    sprawdz.equal(await ocen('document.getElementById("widok").dataset.asystentPanelMotyw'), "dark-emerald");
    await czekaj('getComputedStyle(document.getElementById("widok").shadowRoot.getElementById("przygotuj-import")).backgroundColor === "rgb(40, 45, 49)"');
    for (const szerokosc of [320, 370, 650]) {
      await wywolaj("Emulation.setDeviceMetricsOverride", { width: szerokosc, height: 900, deviceScaleFactor: 1, mobile: false });
      sprawdz.equal(await ocen('document.documentElement.scrollWidth <= innerWidth'), true, "Panel boczny bez przewijania poziomego");
      const obraz = await wywolaj("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
      pliki.writeFileSync(sciezka.join(__dirname, `motyw-panel-boczny-${szerokosc}.png`), Buffer.from(obraz.data, "base64"));
    }
    await wywolaj("Emulation.clearDeviceMetricsOverride", {});
    await opcje.setViewportSize({ width: 360, height: 800 });
    sprawdz.equal(await opcje.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
    await opcje.locator("#tytul-wygladu").scrollIntoViewIfNeeded();
    await opcje.screenshot({ path: sciezka.join(__dirname, "motyw-ustawienia.png") });
    sprawdz.deepEqual(zadaniaZapisu, []);
    sprawdz.deepEqual(bledy, []);
    await kontekst.close();
    kontekst = await silnik.launchPersistentContext(profil, opcjePrzegladarki);
    await kontekst.route("https://**/*", obsluzTrase);
    const ponownaSesja = await kontekst.browser().newBrowserCDPSession();
    await ponownaSesja.send("Extensions.loadUnpacked", { path: katalog });
    const ponownaStrona = await kontekst.newPage();
    await ponownaStrona.goto(adresCRM + "szko.php");
    await ponownaStrona.waitForFunction(() => document.documentElement.dataset.asystentCrmMotyw === "dark-emerald");
    console.log("PASS Dark Emerald: MV3 offline, 10 modeli podstron, ustawienia, synchronizacja dwóch kart, odświeżenie i restart Chrome, auto/system, niezależny panel, formularze i te same węzły analizy, fokus/zaznaczenie/scroll, geometria, otwarty datepicker klasyczny/ulepszony, model Chosen, dynamiczne tła, kolory statusów/opiekunów, kontrast tekstu >=4.5 i obramowania >=3, oryginalny druk/dokument/iframe, A/B 1440 i 760 px. Bez zapisu CRM.");
  } finally {
    await kontekst?.close();
    if (sciezka.resolve(profil).startsWith(sciezka.resolve(__dirname) + sciezka.sep + ".profil-motywu-")) pliki.rmSync(profil, { recursive: true, force: true });
  }
})().catch(blad => { console.error(blad); process.exitCode = 1; });
