"use strict";
const sprawdz = require("node:assert/strict");
const pliki = require("node:fs");
const sciezka = require("node:path");
const { chromium: silnik } = require(process.env.ASYSTENT_PLAYWRIGHT || "playwright");
const katalog = sciezka.resolve(__dirname, "..");
const profil = pliki.mkdtempSync(sciezka.join(__dirname, ".profil-wklejanie-"));

(async () => {
  let przegladarka;
  try {
    przegladarka = await silnik.launchPersistentContext(profil, {
      executablePath: process.env.ASYSTENT_CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
      ignoreDefaultArgs: ["--disable-extensions"], args: ["--enable-unsafe-extension-debugging", "--disable-background-networking", "--disable-component-update", "--host-resolver-rules=MAP * ~NOTFOUND"]
    });
    const sesja = await przegladarka.browser().newBrowserCDPSession();
    const rozszerzenie = await sesja.send("Extensions.loadUnpacked", { path: katalog });
    const robotnik = przegladarka.serviceWorkers()[0] || await przegladarka.waitForEvent("serviceworker");
    await robotnik.evaluate(async () => {
      while (!(await chrome.storage.local.get("asystentUstawienia")).asystentUstawienia) await new Promise(rozwiaz => setTimeout(rozwiaz, 20));
      await chrome.storage.local.set({ asystentUstawienia: { trybPanelu: "plywajacy", trybInterfejsu: "zaawansowany" }, asystentKolejnoscUczestnikow: "nazwisko-imie" });
    });
    const bledy = [], zasoby = [];
    await przegladarka.route("https://**/*", trasa => {
      if (trasa.request().url() !== "https://crm-semper.pl/cmr/wavepanel/klient_os_adm_all.php?id=1") { zasoby.push(trasa.request().url()); return trasa.abort(); }
      return trasa.fulfill({ contentType: "text/html; charset=utf-8", body: `<!doctype html><meta charset="utf-8"><form id="forma">
        <table id="tab_zak"><thead><tr><th>Lp.</th><th>Imię</th><th>Nazwisko</th><th>Stanowisko</th><th>Kierownik</th><th>Telefon 1</th><th>Telefon 2</th><th>E-mail</th><th>Wiersze</th></tr></thead><tbody></tbody></table><button type="submit">Zapisz</button></form>` });
    });
    const karta = await przegladarka.newPage();
    karta.on("pageerror", blad => bledy.push(blad.message));
    await karta.goto("https://crm-semper.pl/cmr/wavepanel/klient_os_adm_all.php?id=1");
    await karta.evaluate(() => {
      globalThis.zapisy = 0; globalThis.klikniecia = 0;
      document.querySelector("form").onsubmit = zdarzenie => { zdarzenie.preventDefault(); zapisy++; };
      globalThis.nowyWiersz = () => {
        document.querySelectorAll("a.add").forEach(przycisk => { przycisk.hidden = true; });
        const wiersz = document.querySelector("tbody").insertRow(); wiersz.insertCell().textContent = "1";
        for (const nazwa of ["imie", "nazwisko", "sta", "kie", "tel1", "tel2", "mail"]) {
          const pole = document.createElement("input"); pole.name = `params[${nazwa}][]`; pole.type = nazwa === "kie" ? "checkbox" : "text"; wiersz.insertCell().append(pole);
        }
        const dodaj = document.createElement("a"); dodaj.className = "add"; dodaj.title = "Dodaj wiersz"; dodaj.href = "#"; dodaj.textContent = "Dodaj";
        dodaj.onclick = zdarzenie => { zdarzenie.preventDefault(); klikniecia++; setTimeout(nowyWiersz, 20); };
        wiersz.insertCell().append(dodaj);
      };
      nowyWiersz();
    });
    const panel = karta.locator("#asystent-crm-panel");
    await panel.waitFor();
    sprawdz.equal(await panel.locator("#kolejnosc").inputValue(), "nazwisko-imie", "zapisana preferencja pozostaje zachowana");
    await panel.locator("#kolejnosc").selectOption("auto");
    const wklej = async (tekst, html = "", zaznaczenie = null) => panel.locator("#faktyczna").evaluate((pole, dane) => {
      pole.focus();
      pole.setSelectionRange(...(dane.zaznaczenie || [0, pole.value.length]));
      const schowek = new DataTransfer();
      if (dane.tekst) schowek.setData("text/plain", dane.tekst);
      if (dane.html) schowek.setData("text/html", dane.html);
      return pole.dispatchEvent(new ClipboardEvent("paste", { clipboardData: schowek, bubbles: true, cancelable: true }));
    }, { tekst, html, zaznaczenie });
    for (const tekstListy of ["Jakub Szczepański, Sławomir Żakowski, Anna Kubik", "Jakub Szczepański; Sławomir Żakowski; Anna Kubik", "Jakub Szczepański; Sławomir Żakowski, Anna Kubik"]) {
      await panel.locator("#faktyczna").fill(tekstListy);
      await panel.locator("#analizuj-liste").click();
      sprawdz.equal(await panel.locator("#podglad-importu tbody tr").count(), 3);
      sprawdz.match(await panel.locator("#podglad-importu .metryka").first().textContent(), /Wszystkie pozycje3/);
      sprawdz.deepEqual(await panel.locator("input.edycja-uczestnika").evaluateAll(pola => pola.map(pole => pole.value)),
        ["Jakub", "Szczepański", "", "Sławomir", "Żakowski", "", "Anna", "Kubik", ""]);
    }
    await panel.locator("#podglad-importu tbody tr").nth(1).getByRole("button", { name: "Zamień imię i nazwisko uczestnika", exact: true }).click();
    sprawdz.equal(await panel.getByLabel("Imię — rekord 2", { exact: true }).inputValue(), "Żakowski");
    sprawdz.equal(await panel.getByLabel("Imię — rekord 1", { exact: true }).inputValue(), "Jakub");
    await panel.getByLabel("Nazwisko — rekord 3", { exact: true }).fill("Kubik-Nowak");
    await panel.getByLabel("Nazwisko — rekord 3", { exact: true }).press("Enter");
    await panel.locator("#podglad-importu tbody tr").first().getByRole("button", { name: "Pomiń", exact: true }).click();
    sprawdz.equal(await panel.locator('#podglad-importu [data-stan="pomin"]').count(), 1);
    sprawdz.equal(await panel.getByLabel("Nazwisko — rekord 3", { exact: true }).inputValue(), "Kubik-Nowak");
    sprawdz.equal(await karta.evaluate(() => klikniecia), 0);

    const tekst = "LP\nNAZWISKO I IMIĘ\n\n1\nNowak Anna\n\n2\nvan der Meer Jan";
    const html = '<html><body><!--StartFragment--><table><tr><th>LP</th><th>NAZWISKO I IMIĘ</th></tr><tr><td>1</td><td><p>Nowak Anna</p></td></tr><tr><td>2</td><td>van der Meer Jan</td></tr></table><!--EndFragment--></body></html>';
    await wklej(tekst, html);
    sprawdz.equal(await panel.locator("#faktyczna").inputValue(), "Nowak Anna\nvan der Meer Jan");
    sprawdz.equal(await panel.locator("#akcje-uczestnikow").isVisible(), false, "paste nie uruchamia importu ani drugiej tabeli");
    await panel.locator("#status-wklejenia").click();
    sprawdz.match(await panel.locator("#opis-wklejenia").textContent(), /tabela HTML/);
    sprawdz.equal(await panel.locator("#oryginal-listy").inputValue(), tekst);
    await panel.locator("#analizuj-liste").click();
    sprawdz.deepEqual(await panel.locator("input.edycja-uczestnika").evaluateAll(pola => pola.map(pole => pole.value)), ["Anna", "Nowak", "", "Jan", "van der Meer", ""]);
    sprawdz.equal(await karta.evaluate(() => klikniecia), 0);
    await panel.locator("#cofnij-czyszczenie").click();
    sprawdz.equal(await panel.locator("#faktyczna").inputValue(), tekst);
    sprawdz.equal(await panel.locator("#faktyczna").evaluate(pole => pole.selectionStart), tekst.length);
    await panel.locator("#analizuj-liste").click();
    sprawdz.equal(await panel.getByLabel("Nazwisko — rekord 2", { exact: true }).inputValue(), "van der Meer");
    await panel.locator("#kolejnosc").selectOption("imie-nazwisko");
    await panel.locator("#analizuj-liste").click();
    sprawdz.equal(await panel.getByLabel("Imię — rekord 1", { exact: true }).inputValue(), "Nowak");
    await panel.locator("#kolejnosc").selectOption("auto");

    for (const zrodlo of [
      '<table><tr><th>Nazwisko</th><th>Imię</th></tr><tr><td>Nowak</td><td>Anna</td></tr></table>',
      '<table><tr><th>Nazwisko<th>Imię<tr><td>Nowak<td>Anna</table>',
      '<table><tr><th>Nazwisko</th><th>Imię</th></tr><tr><td>Nowak<script>globalThis.niebezpieczny=1</script><img src="https://niezaufane.invalid/piksel" onerror="globalThis.niebezpieczny=2"></td><td onclick="globalThis.niebezpieczny=3">Anna</td></tr></table>'
    ]) {
      await wklej("1\nNowak Anna", zrodlo);
      await panel.locator("#analizuj-liste").click();
      sprawdz.equal(await panel.getByLabel("Imię — rekord 1", { exact: true }).inputValue(), "Anna");
      sprawdz.equal(await panel.locator("script,img,[onclick]").count(), 0);
    }
    sprawdz.equal(await karta.evaluate(() => globalThis.niebezpieczny), undefined);
    sprawdz.deepEqual(zasoby, [], "HTML schowka nie wykonuje żądań sieciowych");

    await wklej("", html);
    sprawdz.equal(await panel.locator("#faktyczna").inputValue(), "Nowak Anna\nvan der Meer Jan", "HTML działa również bez text/plain");
    await wklej("Nowak Anna", "<table><tr><td></td></tr></table>");
    await panel.locator("#analizuj-liste").click();
    sprawdz.equal(await panel.locator('#podglad-importu [data-stan="bledny"]').count(), 1, "pusta tabela nie przesłania tekstu");
    await wklej("Nowak Anna\nKowalski Jan", "<table><tr><td>Nowak Anna</td></tr></table>");
    await panel.locator("#analizuj-liste").click();
    sprawdz.equal(await panel.locator("#podglad-importu tbody tr").count(), 2, "sprzeczne reprezentacje nie gubią osoby z tekstu");
    await wklej("Nowak Anna\nKowalski Jan", "<table><tr><th>Nazwisko i imię</th></tr><tr><td>Nowak Anna<br>Kowalski Jan</td></tr></table>");
    sprawdz.equal(await panel.locator("#faktyczna").inputValue(), "Nowak Anna\nKowalski Jan");
    await panel.locator("#analizuj-liste").click();
    sprawdz.equal(await panel.locator('#podglad-importu [data-stan="gotowy"]').count(), 0, "wielowierszowa komórka wymaga weryfikacji");

    for (const zrodlo of ['<table><tr><td rowspan="2">Nowak Anna</td></tr><tr><td>Jan Kowalski</td></tr></table>', '<table><tr><td>Nowak Anna</td></tr></table><p>Kowalski Jan</p>']) {
      await wklej("Nowak Anna\nKowalski Jan", zrodlo);
      sprawdz.equal(await panel.locator("#faktyczna").inputValue(), "Nowak Anna\nKowalski Jan");
      await panel.locator("#analizuj-liste").click();
      sprawdz.equal(await panel.locator('#podglad-importu [data-stan="bledny"]').count(), 2);
    }
    await wklej("Marek Adam\nNiekompletny\nJan 2 Kowalski");
    await panel.locator("#analizuj-liste").click();
    sprawdz.equal(await panel.locator("#podglad-importu tbody tr").count(), 3);
    sprawdz.match(await panel.locator("#podglad-importu").textContent(), /NIEKOMPLETNY/);
    sprawdz.match(await panel.locator("#podglad-importu").textContent(), /BŁĄD PARSOWANIA/);
    await panel.getByLabel("Popraw rekord 2", { exact: true }).fill("Anna Żółć");
    await panel.getByRole("button", { name: "Sprawdź poprawkę", exact: true }).first().click();
    sprawdz.equal(await panel.getByLabel("Imię — rekord 2", { exact: true }).inputValue(), "Anna");

    const dodatkowe = "LP;Nazwisko i imię;Stanowisko;Firma;E-mail;Telefon\n1;Nowak Anna;Doradca;Firma Testowa;anna@example.pl;123456789";
    await wklej(dodatkowe);
    sprawdz.equal(await panel.locator("#faktyczna").inputValue(), dodatkowe);
    await panel.locator("#analizuj-liste").click();
    sprawdz.equal(await panel.locator('#podglad-importu [data-stan="bledny"]').count(), 1);
    await panel.getByRole("button", { name: "Potwierdź pominięcie dodatkowych danych" }).click();
    await panel.locator("#dodaj-hurtowo").click();
    await karta.waitForFunction(() => document.querySelector('input[name="params[sta][]"]').value === "Doradca");
    sprawdz.equal(await karta.locator('input[name="params[tel1][]"]').first().inputValue(), "123456789");
    sprawdz.equal(await karta.locator('input[name="params[mail][]"]').first().inputValue(), "anna@example.pl");

    await wklej("Jan Kowalski\nJan Kowalski");
    await panel.locator("#analizuj-liste").click();
    sprawdz.equal(await panel.locator('#podglad-importu [data-stan="duplikat"]').count(), 1);
    await panel.locator("#podglad-importu tbody tr").nth(1).locator("summary").click();
    await panel.getByRole("button", { name: "To inna osoba — dodaj osobno" }).click();
    await panel.locator("#dodaj-hurtowo").click();
    await karta.waitForFunction(() => [...document.querySelectorAll('input[name="params[imie][]"]')].filter(pole => pole.value === "Jan").length === 2);
    const ileWierszy = await karta.locator("#tab_zak tbody tr").count();
    await panel.locator("#dodaj-hurtowo").click();
    sprawdz.equal(await karta.locator("#tab_zak tbody tr").count(), ileWierszy);
    sprawdz.equal(await karta.evaluate(() => zapisy), 0);

    await panel.locator("#faktyczna").fill("Anna Żółć\nZASTĄP\nPiotr Nowak");
    await wklej("1\nKowalski Jan", "", [10, 16]);
    sprawdz.equal(await panel.locator("#faktyczna").inputValue(), "Anna Żółć\nKowalski Jan\nPiotr Nowak");
    await panel.locator("#analizuj-liste").click();
    sprawdz.equal(await panel.locator("#podglad-importu tbody tr").count(), 3);
    await panel.locator("#faktyczna").fill("Jan Nowak");
    await wklej("Nowy Nieznany", "", [2, 2]);
    sprawdz.equal(await panel.locator("#faktyczna").inputValue(), "JaNowy Nieznanyn Nowak");
    const przedPustym = await panel.locator("#faktyczna").inputValue();
    sprawdz.equal(await wklej(""), true);
    sprawdz.equal(await panel.locator("#faktyczna").inputValue(), przedPustym);
    await wklej(tekst, html);
    await panel.locator("#faktyczna").fill("Anna Żółć");
    sprawdz.equal(await panel.locator("#oryginal-listy").inputValue(), tekst, "ręczna zmiana zachowuje oryginał do wglądu");
    sprawdz.equal(await panel.locator("#cofnij-czyszczenie").isDisabled(), true, "cofnięcie nie nadpisuje późniejszych zmian");
    const dluga = "LP\tNazwisko\tImię\n" + Array.from({ length: 500 }, (_, indeks) => `${indeks + 1}\tTestowy\tJan`).join("\n");
    await wklej(dluga);
    await panel.locator("#analizuj-liste").click();
    sprawdz.equal(await panel.locator("#podglad-importu tbody tr").count(), 500);
    console.log("PASS: HTML/tekst, bezpieczeństwo, fallback, korekty, cofanie, kolumny dodatkowe, duplikaty, import bez zapisu, 500 osób i zaznaczenie.");

    await wklej("Jan Nowak");
    await panel.locator("#otworz-boczny-szybko").click();
    let cel;
    for (let proba = 0; proba < 50 && !cel; proba++) {
      cel = (await sesja.send("Target.getTargets")).targetInfos.find(wpis => wpis.url === `chrome-extension://${rozszerzenie.id}/sidepanel.html`);
      if (!cel) await karta.waitForTimeout(100);
    }
    sprawdz.ok(cel);
    const { sessionId: identyfikatorSesji } = await sesja.send("Target.attachToTarget", { targetId: cel.targetId, flatten: false });
    let numer = 0;
    const oczekujace = new Map();
    sesja.on("Target.receivedMessageFromTarget", zdarzenie => {
      if (zdarzenie.sessionId !== identyfikatorSesji) return;
      const wynik = JSON.parse(zdarzenie.message), wywolanie = oczekujace.get(wynik.id);
      if (wywolanie) { oczekujace.delete(wynik.id); wynik.error ? wywolanie.odrzuc(new Error(wynik.error.message)) : wywolanie.rozwiaz(wynik.result); }
    });
    const ocen = async wyrazenie => {
      const wynik = await new Promise((rozwiaz, odrzuc) => {
        const id = ++numer; oczekujace.set(id, { rozwiaz, odrzuc });
        sesja.send("Target.sendMessageToTarget", { sessionId: identyfikatorSesji, message: JSON.stringify({ id, method: "Runtime.evaluate", params: { expression: wyrazenie, returnByValue: true, awaitPromise: true } }) }).catch(odrzuc);
      });
      if (wynik.exceptionDetails) throw new Error(wynik.exceptionDetails.exception?.description || wynik.exceptionDetails.text);
      return wynik.result.value;
    };
    const czekaj = async wyrazenie => {
      for (let proba = 0; proba < 80; proba++) {
        try { if (await ocen(wyrazenie)) return; } catch { /* Dokument natywnego panelu może się jeszcze ładować. */ }
        await karta.waitForTimeout(100);
      }
      throw new Error("Nie spełniono warunku panelu bocznego: " + wyrazenie);
    };
    const korzen = 'document.getElementById("widok").shadowRoot';
    await czekaj(`!document.getElementById("widok").inert && !!${korzen}?.getElementById("faktyczna")`);
    await ocen(`(() => { const pole = ${korzen}.getElementById("faktyczna"); pole.focus(); pole.setSelectionRange(0,pole.value.length); const dane = new DataTransfer(); dane.setData("text/plain", ${JSON.stringify(tekst)}); dane.setData("text/html", ${JSON.stringify(html)}); pole.dispatchEvent(new ClipboardEvent("paste", {clipboardData:dane,bubbles:true,cancelable:true})); })()`);
    await czekaj(`${korzen}.getElementById("faktyczna").value === "Nowak Anna\\nvan der Meer Jan"`);
    sprawdz.equal(await ocen(`${korzen}.getElementById("faktyczna").selectionStart`), "Nowak Anna\nvan der Meer Jan".length);
    await ocen(`${korzen}.getElementById("analizuj-liste").click()`);
    await czekaj(`${korzen}.querySelectorAll("input.edycja-uczestnika").length === 6`);
    sprawdz.equal(await ocen(`${korzen}.querySelector('input[aria-label="Nazwisko — rekord 2"]').value`), "van der Meer");
    await ocen(`${korzen}.getElementById("status-wklejenia").click()`);
    await czekaj(`${korzen}.getElementById("szczegoly-wklejenia").open`);
    await ocen(`${korzen}.getElementById("cofnij-czyszczenie").click()`);
    await czekaj(`${korzen}.getElementById("faktyczna").value === ${JSON.stringify(tekst)}`);
    for (const szerokosc of [320, 400, 650]) {
      const id = ++numer;
      await sesja.send("Target.sendMessageToTarget", { sessionId: identyfikatorSesji, message: JSON.stringify({ id, method: "Emulation.setDeviceMetricsOverride", params: { width: szerokosc, height: 800, deviceScaleFactor: 1, mobile: false } }) });
      sprawdz.equal(await ocen("document.documentElement.scrollWidth <= innerWidth"), true);
    }
    sprawdz.equal(await karta.evaluate(() => zapisy), 0);
    sprawdz.deepEqual(bledy, []);
    console.log("PASS: prawdziwe MV3 i natywny panel boczny — HTML, przekazywanie schowka, podgląd, kursor, oryginał i cofanie, szerokości 320/400/650.");
  } finally {
    await przegladarka?.close();
    if (sciezka.resolve(profil).startsWith(sciezka.resolve(__dirname) + sciezka.sep + ".profil-wklejanie-")) pliki.rmSync(profil, { recursive: true, force: true });
  }
})().catch(blad => { console.error(blad); process.exitCode = 1; });
