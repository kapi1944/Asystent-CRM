"use strict";
const sprawdz = require("node:assert/strict");
const pliki = require("node:fs");
const sciezka = require("node:path");
const { chromium: silnik } = require(process.env.ASYSTENT_PLAYWRIGHT || "playwright");
const katalog = sciezka.resolve(__dirname, "..");
const profil = pliki.mkdtempSync(sciezka.join(__dirname, ".profil-f2-"));

(async () => {
  let przegladarka;
  try {
    const kontekst = await silnik.launchPersistentContext(profil, {
      executablePath: process.env.ASYSTENT_CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
      ignoreDefaultArgs: ["--disable-extensions"], args: ["--enable-unsafe-extension-debugging", "--disable-background-networking", "--disable-component-update", "--host-resolver-rules=MAP * ~NOTFOUND"]
    });
    przegladarka = kontekst;
    const sesja = await kontekst.browser().newBrowserCDPSession();
    const rozszerzenie = await sesja.send("Extensions.loadUnpacked", { path: katalog });
    const robotnik = kontekst.serviceWorkers()[0] || await kontekst.waitForEvent("serviceworker");
    await robotnik.evaluate(async () => {
      // Ten scenariusz zaczyna od wcześniejszej konfiguracji; czystą bada test F5.
      while (!(await chrome.storage.local.get("asystentUstawienia")).asystentUstawienia) await new Promise(rozwiaz => setTimeout(rozwiaz, 20));
      await chrome.storage.local.set({ asystentUstawienia: { trybPanelu: "plywajacy", trybInterfejsu: "zaawansowany" } });
    });
    await robotnik.evaluate(() => {
      globalThis.otwarciaTestowe = []; globalThis.zamknieciaTestowe = [];
      chrome.sidePanel.onOpened?.addListener(opis => otwarciaTestowe.push(opis));
      chrome.sidePanel.onClosed?.addListener(opis => zamknieciaTestowe.push(opis));
    });
    const bledy = [];
    const dokument = `<!doctype html><meta charset="utf-8"><h1>Uczestnicy — test lokalny</h1><form id="forma">
      <input type="hidden" name="params[id]" value="1"><input type="hidden" name="params[iid]" value="1">
      <table id="tab_zak"><thead><tr><th>Lp.</th><th>Imię</th><th>Nazwisko</th><th>Stanowisko</th><th>Kierownik</th><th>Telefon 1</th><th>Telefon 2</th><th>E-mail</th><th>Wiersze</th></tr></thead><tbody></tbody></table><label>Firma <input id="firma" name="firma"></label><button type="submit">Zapisz</button></form>`;
    await kontekst.route("https://crm-semper.pl/**", trasa => trasa.fulfill({ contentType: "text/html", body: dokument }));
    const karta = await kontekst.newPage();
    karta.on("pageerror", blad => bledy.push(blad.message));
    const przygotujCRM = async strona => strona.evaluate(() => {
      globalThis.klikniecia = 0; globalThis.zapisy = 0;
      document.querySelector("form").onsubmit = zdarzenie => { zdarzenie.preventDefault(); zapisy++; };
      globalThis.nowyWiersz = () => {
        document.querySelectorAll("a.add").forEach(przycisk => { przycisk.hidden = true; });
        const wiersz = document.querySelector("tbody").insertRow(); wiersz.insertCell().textContent = "1";
        for (const nazwa of ["imie", "nazwisko", "sta", "kie", "tel1", "tel2", "mail"]) {
          const pole = document.createElement("input"); pole.name = `params[${nazwa}][]`; pole.type = nazwa === "kie" ? "checkbox" : "text"; wiersz.insertCell().append(pole);
        }
        const dodaj = document.createElement("a"); dodaj.className = "add"; dodaj.title = "Dodaj wiersz"; dodaj.href = "#"; dodaj.textContent = "Dodaj";
        dodaj.onclick = zdarzenie => { zdarzenie.preventDefault(); klikniecia++; setTimeout(nowyWiersz, 70); };
        wiersz.insertCell().append(dodaj);
      };
      nowyWiersz();
    });
    await karta.goto("https://crm-semper.pl/cmr/wavepanel/klient_os_adm_all.php?id=1");
    await przygotujCRM(karta);
    const panel = karta.locator("#asystent-crm-panel");
    await panel.waitFor();
    sprawdz.equal(await panel.locator("#narzedzia-diagnostyczne").evaluate(wezel => wezel.open), false, "diagnostyka jest domyślnie zwinięta");
    const lista = Array.from({ length: 50 }, (_, indeks) => {
      let ziarno = (indeks + 1) * 374761393;
      const nazwisko = Array.from({ length: 10 }, () => { ziarno = Math.imul(ziarno ^ ziarno >>> 13, 1274126177); return String.fromCharCode(65 + (ziarno >>> 0) % 26); }).join("");
      return `Jan\t${nazwisko}`;
    }).join("\n");
    await panel.locator("#faktyczna").fill(lista);
    await panel.locator("#kolejnosc").selectOption("imie-nazwisko");
    await panel.locator("#analizuj-liste").click();
    for (let indeks = 0; indeks < 3; indeks++) {
      const pole = panel.locator(`input[aria-label="Nazwisko — rekord ${indeks + 1}"]`);
      await pole.fill(["Kowalski", "Nowak", "Zielinski"][indeks]); await pole.press("Enter");
    }
    const poprawki = await panel.locator("input.edycja-uczestnika").evaluateAll(pola => pola.map(pole => pole.value));
    await panel.locator("#generuj-serwisowy").evaluate(przycisk => przycisk.click());
    const raportPlywajacy = JSON.parse(await panel.locator("#raport-serwisowy").inputValue());
    sprawdz.equal(raportPlywajacy.trybPanelu, "plywajacy");
    sprawdz.equal(raportPlywajacy.import.razem, 50);
    sprawdz.equal(raportPlywajacy.ostatniaOperacja.kod, "PARTICIPANTS_ANALYZED");
    await panel.locator("#narzedzia-diagnostyczne > summary").click();
    await panel.locator("#narzedzia-diagnostyczne summary").filter({ hasText: "Historia i ustawienia" }).click();
    await panel.locator("#otworz-boczny").click();

    // To rzeczywisty target natywnego sidePanel, nie karta otwarta pod adresem HTML.
    let cel;
    for (let proba = 0; proba < 50 && !cel; proba++) {
      cel = (await sesja.send("Target.getTargets")).targetInfos.find(cel => cel.url === `chrome-extension://${rozszerzenie.id}/sidepanel.html`);
      if (!cel) await karta.waitForTimeout(100);
    }
    sprawdz.ok(cel, "Chrome utworzył natywny panel boczny");
    let { sessionId: identyfikatorSesji } = await sesja.send("Target.attachToTarget", { targetId: cel.targetId, flatten: false });
    let numer = 0;
    const oczekujace = new Map();
    sesja.on("Target.receivedMessageFromTarget", zdarzenie => {
      if (zdarzenie.sessionId !== identyfikatorSesji) return;
      const wynik = JSON.parse(zdarzenie.message);
      const oczekujaceWywolanie = oczekujace.get(wynik.id);
      if (oczekujaceWywolanie) { oczekujace.delete(wynik.id); wynik.error ? oczekujaceWywolanie.odrzuc(new Error(wynik.error.message)) : oczekujaceWywolanie.rozwiaz(wynik.result); }
    });
    const wywolaj = (metoda, parametry) => new Promise((rozwiaz, odrzuc) => {
      const id = ++numer; oczekujace.set(id, { rozwiaz, odrzuc });
      sesja.send("Target.sendMessageToTarget", { sessionId: identyfikatorSesji, message: JSON.stringify({ id, method: metoda, params: parametry }) }).catch(odrzuc);
    });
    const ocen = async wyrazenie => {
      const wynik = await wywolaj("Runtime.evaluate", { expression: wyrazenie, returnByValue: true, awaitPromise: true });
      if (wynik.exceptionDetails) throw new Error(wynik.exceptionDetails.exception?.description || wynik.exceptionDetails.text);
      return wynik.result.value;
    };
    const czekaj = async wyrazenie => {
      for (let proba = 0; proba < 80; proba++) { try { if (await ocen(wyrazenie)) return; } catch { /* Target może jeszcze ładować dokument panelu. */ } await karta.waitForTimeout(100); }
      throw new Error("Nie spełniono warunku panelu: " + wyrazenie + " · " + await ocen('document.getElementById("polaczenie").textContent + " · " + document.getElementById("widok").shadowRoot.querySelector(\'input[aria-label="Nazwisko — rekord 4"]\')?.value'));
    };
    const korzen = 'document.getElementById("widok").shadowRoot';
    await czekaj(`!document.getElementById("widok").inert && ${korzen}.getElementById("faktyczna")?.value.length > 0`);
    sprawdz.equal(await ocen('document.getElementById("szczegoly-polaczenia").open'), false, "diagnostyka panelu bocznego jest domyślnie zwinięta");
    sprawdz.equal(await ocen('document.getElementById("skala-wartosc").textContent'), "90%");
    await wywolaj("Emulation.setDeviceMetricsOverride", { width: 400, height: 500, deviceScaleFactor: 1, mobile: false });
    const obraz = await wywolaj("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
    pliki.writeFileSync(sciezka.join(__dirname, "panel-boczny-podglad.png"), Buffer.from(obraz.data, "base64"));
    await ocen('document.getElementById("skala-domyslna").click()');
    await czekaj('document.getElementById("skala-wartosc").textContent === "100%"');
    const obrazSkali100 = await wywolaj("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
    pliki.writeFileSync(sciezka.join(__dirname, "panel-boczny-skala-100.png"), Buffer.from(obrazSkali100.data, "base64"));
    for (let krok = 0; krok < 3; krok++) await ocen('document.getElementById("skala-zmniejsz").click()');
    await czekaj('document.getElementById("skala-wartosc").textContent === "70%"');
    const obrazSkali70 = await wywolaj("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
    pliki.writeFileSync(sciezka.join(__dirname, "panel-boczny-skala-70.png"), Buffer.from(obrazSkali70.data, "base64"));
    await ocen('document.getElementById("szczegoly-polaczenia").scrollIntoView({block:"start"}); document.getElementById("szczegoly-polaczenia").querySelector("summary").click()');
    const obrazDiagnostyki = await wywolaj("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
    pliki.writeFileSync(sciezka.join(__dirname, "panel-boczny-diagnostyka.png"), Buffer.from(obrazDiagnostyki.data, "base64"));
    await ocen('document.getElementById("szczegoly-polaczenia").querySelector("summary").click()');
    await ocen("window.scrollTo(0, 0)");
    await ocen('document.getElementById("skala-domyslna").click()');
    await ocen('document.getElementById("skala-zmniejsz").click()');
    await ocen('document.getElementById("skala-zmniejsz").click()');
    await czekaj('document.getElementById("skala-wartosc").textContent === "80%"');
    await czekaj('chrome.storage.local.get("asystentUstawienia").then(zapis => zapis.asystentUstawienia.skalaPaneluBocznego === 80)');
    for (let krok = 0; krok < 4; krok++) await ocen('document.getElementById("skala-zwieksz").click()');
    await czekaj('document.getElementById("skala-wartosc").textContent === "120%"');
    sprawdz.equal(await ocen("document.documentElement.scrollWidth <= innerWidth"), true, "powiększony panel boczny nie przewija poziomo");
    await ocen('document.getElementById("skala-domyslna").click()');
    await czekaj('document.getElementById("skala-wartosc").textContent === "100%"');
    await ocen('document.getElementById("skala-zmniejsz").click()');
    await ocen('document.getElementById("skala-zmniejsz").click()');
    await czekaj('document.getElementById("skala-wartosc").textContent === "80%"');
    sprawdz.equal(await panel.isHidden(), true);
    sprawdz.equal(await ocen(`${korzen}.getElementById("faktyczna").value`), lista);
    sprawdz.deepEqual(await ocen(`[...${korzen}.querySelectorAll("input.edycja-uczestnika")].map(pole=>pole.value)`), poprawki);
    sprawdz.equal(await robotnik.evaluate(() => otwarciaTestowe.length), 1);
    sprawdz.equal(await robotnik.evaluate(() => chrome.storage.local.get("asystentUstawienia").then(zapis => zapis.asystentUstawienia.trybPanelu)), "boczny");
    for (const szerokosc of [320, 360, 400, 480, 600, 650, 800]) {
      const wysokosc = 800;
      await wywolaj("Emulation.setDeviceMetricsOverride", { width: szerokosc, height: wysokosc, deviceScaleFactor: 1, mobile: false });
      sprawdz.equal(await ocen("document.documentElement.scrollWidth <= innerWidth"), true);
      if (szerokosc === 320) {
        await ocen('document.getElementById("skala-zmniejsz").click()');
        await czekaj('document.getElementById("skala-wartosc").textContent === "70%"');
        sprawdz.equal(await ocen('document.getElementById("skala-zmniejsz").disabled'), true);
        sprawdz.equal(await ocen("document.documentElement.scrollWidth <= innerWidth"), true, "skala 70% nie rozszerza panelu bocznego");
        for (let krok = 0; krok < 5; krok++) await ocen('document.getElementById("skala-zwieksz").click()');
        await czekaj('document.getElementById("skala-wartosc").textContent === "120%"');
        sprawdz.equal(await ocen('document.getElementById("skala-zwieksz").disabled'), true);
        sprawdz.equal(await ocen("document.documentElement.scrollWidth <= innerWidth"), true, "skala 120% nie rozszerza panelu bocznego");
        await ocen('document.getElementById("skala-domyslna").click()');
        await czekaj('document.getElementById("skala-wartosc").textContent === "100%"');
        await ocen('document.getElementById("skala-zmniejsz").click()');
        await ocen('document.getElementById("skala-zmniejsz").click()');
        await czekaj('document.getElementById("skala-wartosc").textContent === "80%"');
      }
      sprawdz.equal(await ocen(`(() => { const pojemnik = ${korzen}.querySelector('.przewijanie-tabeli'); return pojemnik.scrollWidth <= pojemnik.clientWidth; })()`), true, `Tabela boczna ${szerokosc} px`);
      sprawdz.equal(await ocen(`[...${korzen}.querySelectorAll('.asystent-status-badge')].every(znacznik => getComputedStyle(znacznik).whiteSpace === 'nowrap' && getComputedStyle(znacznik).overflowWrap === 'normal')`), true);
      sprawdz.equal(await ocen(`getComputedStyle(${korzen}.querySelector('#podglad-importu tbody tr')).display`), szerokosc >= 600 ? "table-row" : "grid");
      sprawdz.equal(await ocen(`${korzen}.querySelector('.znacznik-statusu').getAttribute('data-stan')`), "gotowy");
      await ocen(`${korzen}.querySelector('#podglad-importu table').scrollIntoView({block:'start'})`);
      const obrazRozmiaru = await wywolaj("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
      pliki.writeFileSync(sciezka.join(__dirname, `tabela-boczny-${szerokosc}.png`), Buffer.from(obrazRozmiaru.data, "base64"));
    }
    await wywolaj("Emulation.clearDeviceMetricsOverride", {});
    // Zmiana rozmiaru nie zastępuje aktywnego pola ani jego niezapisanej wartości.
    await ocen(`(() => { const pole=${korzen}.querySelector('input[aria-label="Nazwisko — rekord 4"]'); pole.focus(); globalThis.polePrzedZmianaRozmiaru=pole; pole.value='Niezapisana poprawka'; })()`);
    for (const szerokosc of [800, 320, 650]) {
      await wywolaj("Emulation.setDeviceMetricsOverride", { width: szerokosc, height: 800, deviceScaleFactor: 1, mobile: false });
      sprawdz.equal(await ocen(`${korzen}.activeElement === polePrzedZmianaRozmiaru && polePrzedZmianaRozmiaru.value === 'Niezapisana poprawka'`), true);
    }
    await ocen(`polePrzedZmianaRozmiaru.value=${JSON.stringify(poprawki[10])}; polePrzedZmianaRozmiaru.blur()`);
    await ocen(`${korzen}.querySelector('[aria-label="Dodaj e-mail — rekord 4"]').click()`);
    await czekaj(`${korzen}.querySelector('#podglad-importu tbody tr:nth-child(4) td:nth-child(5)').classList.contains('email-odsloniety')`);
    sprawdz.ok(await ocen(`${korzen}.querySelector('input[aria-label="E-mail — rekord 4"]').getBoundingClientRect().width > 100`), "Puste pole e-mail można odsłonić także w natywnym panelu");
    await wywolaj("Emulation.clearDeviceMetricsOverride", {});
    console.log("PASS: prawdziwe MV3, storage, sidePanel.open/onOpened, ukrycie pływającego, 50 osób i trzy ręczne poprawki");
    await ocen(`${korzen}.getElementById("generuj-serwisowy").click()`);
    await czekaj(`JSON.parse(${korzen}.getElementById("raport-serwisowy").value).trybPanelu === "boczny"`);
    const raportBoczny = await ocen(`JSON.parse(${korzen}.getElementById("raport-serwisowy").value)`);
    sprawdz.equal(raportBoczny.widok, raportPlywajacy.widok);
    sprawdz.equal(raportBoczny.adapter, raportPlywajacy.adapter);
    sprawdz.deepEqual(raportBoczny.import, raportPlywajacy.import);
    sprawdz.equal(raportBoczny.obserwator.aktywny, true);
    sprawdz.equal(JSON.stringify(raportBoczny).includes("Kowalski"), false);
    sprawdz.equal(await ocen(`${korzen}.querySelector('#podglad-importu [data-status-kod="PARTICIPANTS_ANALYZED"]').getAttribute("data-status-typ")`), "SUCCESS");
    await ocen(`(() => { const pole=${korzen}.querySelector('input[aria-label="Nazwisko — rekord 4"]'); pole.value=""; pole.dispatchEvent(new Event("input",{bubbles:true})); pole.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true})); })()`);
    await czekaj(`${korzen}.getElementById("dodaj-hurtowo").textContent === "Dodaj 49 uczestników"`);
    sprawdz.equal(await ocen(`${korzen}.querySelector('#podglad-importu [data-status-kod="PARTICIPANTS_REVIEW_REQUIRED"]').getAttribute("data-status-typ")`), "WARNING");
    sprawdz.match(await panel.locator('#podglad-importu [data-status-kod="PARTICIPANTS_REVIEW_REQUIRED"]').textContent(), /Poprawne: 49.*Wymagają sprawdzenia: 1/);
    console.log("PASS F3: wspólny status SUCCESS/WARNING, raport w obu trybach, brak nazwisk i poprawne liczniki po edycji pojedynczego uczestnika");
    await ocen(`(() => { const pole=${korzen}.querySelector('input[aria-label="Nazwisko — rekord 4"]'); pole.value=${JSON.stringify(poprawki[10])}; pole.dispatchEvent(new Event("input",{bubbles:true})); pole.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true})); })()`);
    await czekaj(`${korzen}.getElementById("dodaj-hurtowo").textContent === "Dodaj 50 uczestników"`);

    await ocen(`(() => { const pole=${korzen}.getElementById("wiadomosc"); pole.value="Dane firmy/faktury:\\nFirma: Testowa spolka"; pole.dispatchEvent(new Event("input",{bubbles:true})); ${korzen}.getElementById("parsuj").click(); })()`);
    await czekaj(`${korzen}.getElementById("dane")?.textContent.includes("Testowa spolka")`);
    await ocen(`${korzen}.getElementById("przygotuj").click()`);
    await czekaj(`${korzen}.querySelectorAll(".przypisanie").length === 1`);
    await ocen(`(() => { const pole=${korzen}.querySelector('.przypisanie input[type="checkbox"]'); pole.checked=true; pole.dispatchEvent(new Event("change",{bubbles:true})); ${korzen}.getElementById("wypelnij").click(); })()`);
    await karta.waitForFunction(() => document.getElementById("firma").value === "Testowa spolka");
    sprawdz.equal(await karta.evaluate(() => zapisy), 0);
    await ocen(`${korzen}.getElementById("usun-dane").click()`);
    await czekaj(`${korzen}.getElementById("dane")?.textContent.includes("Brak rozpoznanych")`);
    await ocen(`(() => { const pole=${korzen}.getElementById("tryb-diagnostyczny"); pole.checked=true; pole.dispatchEvent(new Event("change",{bubbles:true})); })()`);
    await czekaj(`${korzen}.getElementById("sekcja-diagnostyki")?.hidden === false`);
    await ocen(`${korzen}.getElementById("analizuj").click()`);
    await czekaj(`${korzen}.getElementById("raport-diagnostyczny")?.value.startsWith("{")`);
    sprawdz.equal(await ocen(`${korzen}.getElementById("raport-diagnostyczny").value.includes("Testowa spolka")`), false);
    console.log("PASS: natywny panel korzysta ze wspólnego autofillu bez submit, diagnostyki z redakcją i usuwania danych roboczych");

    await ocen(`(() => { const pole = ${korzen}.querySelector('input[aria-label="Nazwisko — rekord 4"]'); pole.value="Wisniewski"; pole.dispatchEvent(new Event("input",{bubbles:true})); pole.dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true})); })()`);
    await czekaj(`document.getElementById("polaczenie").dataset.statusKod === "CONNECTION_READY" && ${korzen}.querySelector('input[aria-label="Nazwisko — rekord 4"]')?.value === "Wisniewski"`);
    await ocen(`(() => { const pole=${korzen}.querySelector('input[aria-label="Nazwisko — rekord 4"]'); pole.value="Wisniewska"; pole.dispatchEvent(new Event("input",{bubbles:true})); pole.dispatchEvent(new Event("blur")); pole.closest("tr").querySelector(".zamiana-nazwy").click(); })()`);
    await czekaj(`document.getElementById("polaczenie").dataset.statusKod === "CONNECTION_READY" && ${korzen}.querySelector('input[aria-label="Imię — rekord 4"]')?.value === "Wisniewska"`);
    await ocen(`${korzen}.querySelector('input[aria-label="Imię — rekord 4"]').closest("tr").querySelector(".zamiana-nazwy").click()`);
    await czekaj(`document.getElementById("polaczenie").dataset.statusKod === "CONNECTION_READY" && ${korzen}.querySelector('input[aria-label="Nazwisko — rekord 4"]')?.value === "Wisniewska"`);
    poprawki[10] = "Wisniewska";
    const druga = await kontekst.newPage();
    druga.on("pageerror", blad => bledy.push(blad.message));
    await druga.goto("https://crm-semper.pl/cmr/wavepanel/klient_os_adm_all.php?id=2");
    await przygotujCRM(druga);
    await czekaj(`!document.getElementById("widok").inert && ${korzen}.getElementById("faktyczna")?.value === ""`);
    sprawdz.equal(await druga.locator("#asystent-crm-panel").isHidden(), true);
    sprawdz.equal(await panel.locator("#faktyczna").inputValue(), lista);
    // Zmiana ukrytego ID bez zmiany URL unieważnia polecenie oparte na starym podglądzie.
    await druga.evaluate(() => { document.querySelector('[name="params[iid]"]').value = "inny-termin"; });
    await ocen(`${korzen}.getElementById("pusty-uczestnik").click()`);
    await czekaj('document.getElementById("polaczenie").getAttribute("data-status-kod") === "COMMAND_REJECTED"');
    sprawdz.equal(await druga.locator('[name="params[imie][]"]').inputValue(), "");
    await druga.reload();
    await przygotujCRM(druga);
    await czekaj(`!document.getElementById("widok").inert && ${korzen}.getElementById("faktyczna")?.value === ""`);
    sprawdz.equal(await robotnik.evaluate(() => chrome.storage.local.get("asystentUstawienia").then(zapis => zapis.asystentUstawienia.trybPanelu)), "boczny");
    await druga.goto("https://crm-semper.pl/inny-zakres/");
    await czekaj('document.getElementById("widok").inert && !document.getElementById("widok").shadowRoot.querySelector("#faktyczna")');
    await druga.close();
    await karta.bringToFront();
    await czekaj(`!document.getElementById("widok").inert && ${korzen}.getElementById("faktyczna")?.value.length > 0`);
    sprawdz.deepEqual(await ocen(`[...${korzen}.querySelectorAll("input.edycja-uczestnika")].map(pole=>pole.value)`), poprawki);
    console.log("PASS: edycja w natywnym panelu, dwie karty, blokada starego ID formularza, reload, strona poza CRM, zamknięcie karty i odtworzenie stanu właściwej karty");

    await robotnik.evaluate(() => [...polaczeniaPanelu][0].port.disconnect());
    await czekaj('document.getElementById("widok").inert && document.getElementById("polaczenie").title.includes("Utracono")');
    sprawdz.equal(await ocen('document.getElementById("polacz").hidden'), false, "ponowne połączenie pozostaje dostępne przy zwiniętej diagnostyce");
    sprawdz.equal(await panel.isHidden(), true);
    await ocen('document.getElementById("serwis-generuj").click()');
    const raportRozlaczenia = await ocen('JSON.parse(document.getElementById("serwis-raport").value)');
    sprawdz.equal(raportRozlaczenia.polaczenie, "rozlaczono");
    sprawdz.ok(raportRozlaczenia.bledyOstrzezenia.some(status => status.kod === "CONNECTION_LOST"));
    sprawdz.equal(JSON.stringify(raportRozlaczenia).includes("Kowalski"), false);
    console.log("PASS F3: lokalny raport serwisowy jest dostępny po utracie połączenia i zawiera kod ostrzeżenia bez danych osób");
    await ocen('document.getElementById("polacz").click()');
    await czekaj(`!document.getElementById("widok").inert && ${korzen}.getElementById("faktyczna")?.value.length > 0`);
    sprawdz.deepEqual(await ocen(`[...${korzen}.querySelectorAll("input.edycja-uczestnika")].map(pole=>pole.value)`), poprawki);
    console.log("PASS: rzeczywiste rozłączenie Port blokuje UI bez pokazywania pływającego; jawne połączenie odtwarza stan");

    await ocen(`(() => { const przycisk=${korzen}.getElementById("dodaj-hurtowo"); przycisk.click(); przycisk.click(); })()`);
    await karta.waitForFunction(() => globalThis.klikniecia > 0);
    await czekaj(`!document.getElementById("widok").inert && !document.getElementById("powrot").disabled && ${korzen}.getElementById("anuluj-import")?.hidden === false`);
    sprawdz.equal(await ocen(`(() => { const pasek = ${korzen}.getElementById('pasek-postepu'); return pasek.hasAttribute('value') ? pasek.max === 50 : pasek.max === 49; })()`), true);
    sprawdz.equal(await ocen(`${korzen}.getElementById('pasek-postepu').hidden`), false);
    await ocen('document.getElementById("powrot").click()');
    await panel.waitFor({ state: "visible" });
    sprawdz.equal(await panel.locator("#skala-wartosc").textContent(), "90%", "skala panelu pływającego jest niezależna");
    await panel.locator("#skala-zwieksz").click();
    await panel.waitForFunction(() => document.querySelector("#asystent-crm-panel").shadowRoot.querySelector("#skala-wartosc").textContent === "100%");
    sprawdz.equal(await robotnik.evaluate(() => chrome.storage.local.get("asystentUstawienia").then(zapis => zapis.asystentUstawienia.skalaPaneluBocznego)), 80);
    sprawdz.deepEqual(await panel.locator("input.edycja-uczestnika").evaluateAll(pola => pola.map(pole => pole.value)), poprawki);
    sprawdz.equal(await robotnik.evaluate(() => chrome.storage.local.get("asystentUstawienia").then(zapis => zapis.asystentUstawienia.trybPanelu)), "plywajacy");
    await karta.waitForFunction(() => document.querySelector("#asystent-crm-panel").shadowRoot.getElementById("postep-importu").dataset.statusKod === "IMPORT_COMPLETED", null, { timeout: 15000 }).catch(async blad => { throw new Error(blad.message + " · " + await panel.locator("#postep-importu").textContent()); });
    sprawdz.equal(await karta.locator("#tab_zak tbody tr").count(), 50);
    sprawdz.equal(await karta.evaluate(() => klikniecia), 49);
    sprawdz.equal(await karta.evaluate(() => zapisy), 0);
    sprawdz.equal(await panel.locator("#pasek-postepu").evaluate(pasek => pasek.value === 50 && pasek.max === 50), true);
    await panel.locator("#generuj-serwisowy").evaluate(przycisk => przycisk.click());
    const raportImportu = JSON.parse(await panel.locator("#raport-serwisowy").inputValue());
    sprawdz.equal(raportImportu.import.stan, "zakonczony");
    sprawdz.equal(raportImportu.import.wykonane, 50);
    sprawdz.equal(raportImportu.import.pozostalo, 0);
    sprawdz.equal(raportImportu.import.zapisSerwera, "niepotwierdzony");
    sprawdz.equal(raportImportu.ostatniaOperacja.kod, "IMPORT_COMPLETED");
    sprawdz.equal(await robotnik.evaluate(() => zamknieciaTestowe.length), 1);
    sprawdz.equal(await robotnik.evaluate(() => chrome.storage.local.get().then(zapis => Object.keys(zapis).filter(klucz => !["asystentUstawienia", "asystentLogoCRM", "asystentKolejnoscUczestnikow", "asystentHistoria"].includes(klucz)).length)), 0);
    console.log("PASS: przełączenie podczas trwającego importu: jedna operacja, dokładnie 50 osób i 49 kliknięć Dodaj, brak submit, sidePanel.close/onClosed, brak trwałego zapisu listy");
    await panel.locator("#tryb-panelu").selectOption("boczny");
    await panel.waitFor({ state: "hidden" });
    cel = null;
    for (let proba = 0; proba < 50 && !cel; proba++) {
      cel = (await sesja.send("Target.getTargets")).targetInfos.find(wpis => wpis.url === `chrome-extension://${rozszerzenie.id}/sidepanel.html`);
      if (!cel) await karta.waitForTimeout(100);
    }
    sprawdz.ok(cel, "panel boczny otworzył się ponownie");
    ({ sessionId: identyfikatorSesji } = await sesja.send("Target.attachToTarget", { targetId: cel.targetId, flatten: false }));
    await czekaj('document.getElementById("skala-wartosc").textContent === "80%"');
    sprawdz.equal(await ocen('document.getElementById("widok").shadowRoot.lastElementChild.style.zoom'), "0.8");
    sprawdz.equal(await robotnik.evaluate(() => chrome.storage.local.get("asystentUstawienia").then(zapis => zapis.asystentUstawienia.skalaPaneluPlywajacego)), 100);
    sprawdz.equal(await robotnik.evaluate(() => otwarciaTestowe.length), 2);
    await robotnik.evaluate(async () => { const [karta] = await chrome.tabs.query({ active: true, currentWindow: true }); await chrome.sidePanel.close({ windowId: karta.windowId }); });
    await karta.waitForTimeout(1200);
    sprawdz.equal(await panel.isHidden(), true);
    console.log("PASS: otwarcie ustawieniem trybu i zamknięcie natywnego panelu nie pokazują samoczynnie pływającego");
    sprawdz.deepEqual(bledy, []);
  } finally {
    await przegladarka?.close();
    // Usuwamy wyłącznie utworzony przez ten test katalog w katalogu testów.
    if (sciezka.resolve(profil).startsWith(sciezka.resolve(__dirname) + sciezka.sep + ".profil-f2-")) pliki.rmSync(profil, { recursive: true, force: true });
  }
})().catch(blad => { console.error(blad); process.exitCode = 1; });
