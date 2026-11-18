"use strict";
const sprawdz = require("node:assert/strict");
const sciezka = require("node:path");
const { chromium: silnik } = require(process.env.ASYSTENT_PLAYWRIGHT || "playwright");
(async () => {
  const przegladarka = await silnik.launch({ executablePath: process.env.ASYSTENT_CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
    args: ["--disable-background-networking", "--host-resolver-rules=MAP * ~NOTFOUND"] });
  try {
    const kontekstPrzegladarki = await przegladarka.newContext();
    const strona = await kontekstPrzegladarki.newPage();
    const bledy = []; strona.on("pageerror", blad => bledy.push(blad.message));
    await strona.route("**/*", trasa => trasa.fulfill({ contentType: "text/html; charset=utf-8", body: `<!doctype html><form id="forma"><table id="tab_zak"><thead><tr><th>Lp.</th><th>Imię</th><th>Nazwisko</th><th>Stanowisko</th><th>Kierownik</th><th>Telefon 1</th><th>Telefon 2</th><th>E-mail</th><th>Akcje</th></tr></thead><tbody></tbody></table><button type="submit">Zapisz</button></form>` }));
    await strona.addInitScript(() => {
      globalThis.chrome = { storage: { local: {
        get: async () => JSON.parse(localStorage.getItem("test-pamiec") || "{}"),
        set: async dane => localStorage.setItem("test-pamiec", JSON.stringify({ ...JSON.parse(localStorage.getItem("test-pamiec") || "{}"), ...dane })),
        remove: async klucz => { const zapis = JSON.parse(localStorage.getItem("test-pamiec") || "{}"); delete zapis[klucz]; localStorage.setItem("test-pamiec", JSON.stringify(zapis)); }
      } } };
    });
    await strona.goto("https://crm-semper.pl/cmr/wavepanel/klient_os_adm_all.php");
    const przygotujCrm = async () => strona.evaluate(() => {
      globalThis.klikniecia = 0; globalThis.zapisy = 0;
      document.querySelector("form").onsubmit = zdarzenie => { zdarzenie.preventDefault(); globalThis.zapisy++; };
      globalThis.utworzWiersz = () => {
        document.querySelectorAll("a.add").forEach(przycisk => { przycisk.hidden = true; });
        const wiersz = document.querySelector("tbody").insertRow(); wiersz.insertCell().textContent = "1";
        for (const nazwa of ["imie", "nazwisko", "sta", "kie", "tel1", "tel2", "mail"]) {
          const pole = document.createElement("input"); pole.name = `params[${nazwa}][]`; pole.type = nazwa === "kie" ? "checkbox" : "text"; wiersz.insertCell().append(pole);
        }
        const dodaj = document.createElement("a"); dodaj.href = "#"; dodaj.className = "add"; dodaj.title = "Dodaj wiersz"; dodaj.textContent = "Dodaj";
        dodaj.onclick = zdarzenie => { zdarzenie.preventDefault(); globalThis.klikniecia++; setTimeout(globalThis.utworzWiersz, 40); };
        wiersz.insertCell().append(dodaj); return wiersz;
      };
      globalThis.utworzWiersz(); globalThis.utworzWiersz();
    });
    await przygotujCrm();
    const uruchomPanel = async () => {
      await require("./style.cjs")(strona);
      for (const nazwa of ["slowniki-pesel-dane.js", "slowniki-pesel.js", "uczestnicy.js", "statusy.js", "zgloszenia.js", "dom.js", "diagnostyka.js", "dokumenty.js", "panel.js"]) await strona.addScriptTag({ path: sciezka.resolve(__dirname, "..", nazwa) });
    };
    await uruchomPanel();
    const panel = strona.locator("#asystent-crm-panel");
    const przygotuj = async tekst => { await panel.locator("#faktyczna").fill(tekst); await panel.locator("#przygotuj-import").click(); };
    const zakoncz = async () => strona.waitForFunction(() => {
      const cien = document.querySelector("#asystent-crm-panel").shadowRoot;
      return cien.querySelector("#anuluj-import").hidden && /^(Dodano|Anulowano)/.test(cien.querySelector("#postep-importu").textContent);
    });
    const zresetuj = async ile => {
      await strona.evaluate(ile => {
        const poprzednia = document.querySelector("table"); const nowa = poprzednia.cloneNode(true); nowa.tBodies[0].replaceChildren(); poprzednia.replaceWith(nowa);
        globalThis.klikniecia = 0; for (let numer = 0; numer < ile; numer++) globalThis.utworzWiersz();
      }, ile);
      await strona.waitForTimeout(400);
    };
    await przygotuj("Jan Kowalski\tjan@x.pl\nAnna Nowak");
    sprawdz.equal(await strona.locator('input[name="params[imie][]"]').first().inputValue(), "");
    await strona.evaluate(() => document.querySelectorAll("a.add").forEach(przycisk => przycisk.remove()));
    await panel.locator("#dodaj-hurtowo").click(); await zakoncz();
    sprawdz.equal(await strona.evaluate(() => globalThis.klikniecia), 0);
    sprawdz.equal(await strona.locator('input[name="params[mail][]"]').first().inputValue(), "jan@x.pl");
    await panel.locator("#dodaj-hurtowo").click(); sprawdz.equal(await strona.locator("#tab_zak tbody tr").count(), 2);
    for (const [ile, tekst, klikniecia] of [[1, "Jan Kowalski", 0], [1, "Jan Kowalski\nAnna Nowak", 1], [1, "Jan Kowalski\nAnna Nowak\nPiotr Zieliński\nEwa Druga", 3]]) {
      await zresetuj(ile); await przygotuj(tekst); await panel.locator("#dodaj-hurtowo").click(); await zakoncz();
      sprawdz.equal(await strona.evaluate(() => globalThis.klikniecia), klikniecia);
    }
    for (const liczba of [10, 50]) {
      await zresetuj(1);
      const lista = Array.from({ length: liczba }, (_, indeks) => {
        let ziarno = indeks + 12345;
        const nazwisko = Array.from({ length: 10 }, () => { ziarno = Math.imul(ziarno ^ ziarno >>> 13, 1274126177); return String.fromCharCode(65 + (ziarno >>> 0) % 26); }).join("");
        return "Jan\t" + nazwisko;
      }).join("\n");
      await przygotuj(lista);
      await panel.locator("#dodaj-hurtowo").evaluate(przycisk => { przycisk.click(); przycisk.click(); });
      await zakoncz();
      sprawdz.equal(await strona.locator("#tab_zak tbody tr").count(), liczba);
      sprawdz.equal(await strona.evaluate(() => globalThis.klikniecia), liczba - 1);
      sprawdz.equal(await panel.locator("#postep-importu").getAttribute("data-status-kod"), "IMPORT_COMPLETED");
      sprawdz.match(await panel.locator("#postep-importu").textContent(), /Pozostało: 0.*Zapis serwera niepotwierdzony/);
    }
    await zresetuj(1); await przygotuj("Jan Kowalski\nNiekompletny");
    await panel.locator("#dodaj-hurtowo").click(); await zakoncz();
    sprawdz.equal(await strona.locator('input[name="params[imie][]"]').evaluateAll(pola => pola.filter(pole => pole.value).length), 1);
    await zresetuj(1);
    await strona.evaluate(() => { document.querySelector('[name="params[imie][]"]').value = "Jan"; document.querySelector('[name="params[nazwisko][]"]').value = "Kowalski"; });
    await przygotuj("Jan Kowalski\nJan Kowalskii\nAnna Nowak\nAnna Nowak");
    await panel.locator("#porownaj").click(); await panel.locator("#dodaj-brakujacych").click(); await zakoncz();
    sprawdz.equal(await strona.locator("#tab_zak tbody tr").count(), 2);
    sprawdz.equal(await strona.locator('input[name="params[imie][]"]').nth(1).inputValue(), "Anna");
    await zresetuj(2);
    await strona.evaluate(() => {
      const imiona = document.querySelectorAll('[name="params[imie][]"]');
      const nazwiska = document.querySelectorAll('[name="params[nazwisko][]"]');
      imiona[0].value = "Jan"; nazwiska[0].value = "Kowalski";
      imiona[1].value = "Anna"; nazwiska[1].value = "Nowak";
    });
    await przygotuj("Kowalski Jan\nNowak Anna\nZieliński Piotr");
    await panel.locator("#porownaj").click(); await panel.locator("#dodaj-brakujacych").click(); await zakoncz();
    sprawdz.equal(await strona.locator("#tab_zak tbody tr").count(), 3);
    sprawdz.equal(await strona.locator('input[name="params[imie][]"]').nth(2).inputValue(), "Piotr");
    sprawdz.equal(await strona.locator('input[name="params[nazwisko][]"]').nth(2).inputValue(), "Zieliński");
    await zresetuj(1); await przygotuj("Jan Kowalski\nAnna Nowak");
    await strona.evaluate(() => {
      const pole = document.querySelector('[name="params[tel1][]"]');
      // Pola Dodaj wielu są wpisywane natywnym setterem bez zdarzeń change.
      const wlasciwosc = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
      Object.defineProperty(HTMLInputElement.prototype, "value", { ...wlasciwosc, set(wartosc) {
        if (this === pole && wartosc === "111111111") {
          Object.defineProperty(HTMLInputElement.prototype, "value", wlasciwosc);
          wlasciwosc.set.call(this, "");
        } else wlasciwosc.set.call(this, wartosc);
      } });
    });
    await panel.locator("#dodaj-hurtowo").click(); await zakoncz();
    sprawdz.match(await panel.locator("#postep-importu").textContent(), /zatrzymany na rekordzie 1/);
    await panel.locator("#podglad-importu tr").nth(1).getByRole("button", { name: "Zamień imię i nazwisko uczestnika", exact: true }).click();
    await panel.locator("#ponow-import").click(); await zakoncz();
    sprawdz.match(await panel.locator("#postep-importu").textContent(), /Imię\/Nazwisko częściowego rekordu zostały zmienione/);
    sprawdz.equal(await strona.locator('input[name="params[imie][]"]').first().inputValue(), "Jan");
    await panel.locator("#podglad-importu tr").nth(1).getByRole("button", { name: "Zamień imię i nazwisko uczestnika", exact: true }).click();
    await panel.locator("#dodaj-hurtowo").click(); await zakoncz();
    sprawdz.equal(await strona.locator("#tab_zak tbody tr").count(), 2);
    sprawdz.equal(await strona.locator('input[name="params[tel1][]"]').first().inputValue(), "111111111");
    await zresetuj(1); await przygotuj("Jan Kowalski\nAnna Nowak\nPiotr Zieliński");
    await panel.locator("#dodaj-hurtowo").click(); await panel.locator("#anuluj-import").click(); await zakoncz();
    sprawdz.match(await panel.locator("#postep-importu").textContent(), /Anulowano/);
    await panel.locator("#ponow-import").click(); await zakoncz();
    sprawdz.equal(await strona.locator('input[name="params[imie][]"]').evaluateAll(pola => pola.filter(pole => pole.value).length), 3);
    // Chrome headless nie ukrywa dokumentu przy bringToFront: zdarzenie ukrycia symulujemy jawnie.
    await zresetuj(1); await przygotuj("Jan Kowalski\nAnna Nowak\nPiotr Zieliński");
    await panel.locator("#dodaj-hurtowo").click();
    await strona.evaluate(() => {
      Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
      document.dispatchEvent(new Event("visibilitychange"));
      delete document.visibilityState;
    });
    await zakoncz();
    sprawdz.equal(await panel.locator("#postep-importu").getAttribute("data-status-kod"), "IMPORT_CANCELLED");
    sprawdz.equal(await strona.locator('input[name="params[imie][]"]').evaluateAll(pola => pola.filter(pole => pole.value).length), 0);
    await strona.waitForTimeout(100);
    await panel.locator("#ponow-import").click(); await zakoncz();
    sprawdz.equal(await strona.locator('input[name="params[imie][]"]').evaluateAll(pola => pola.filter(pole => pole.value).length), 3);
    const timeout = await strona.evaluate(async () => {
      const przycisk = AsystentCRM.formularzDodajWielu().przycisk; przycisk.onclick = zdarzenie => zdarzenie.preventDefault();
      try { await AsystentCRM.dodajWierszImportu(document.querySelector("table"), przycisk, () => false, 35); } catch (blad) { return blad.message; }
    }); sprawdz.match(timeout, /Timeout/);
    const powtorka = await strona.evaluate(async () => {
      const przed = globalThis.klikniecia;
      const przycisk = AsystentCRM.formularzDodajWielu().przycisk;
      try { await AsystentCRM.dodajWierszImportu(document.querySelector("table"), przycisk, () => false, 35); }
      catch (blad) { return { komunikat: blad.message, klikniecia: globalThis.klikniecia - przed }; }
    });
    sprawdz.match(powtorka.komunikat, /nie zostało potwierdzone/); sprawdz.equal(powtorka.klikniecia, 0);
    await strona.evaluate(() => { globalThis.utworzWiersz(); AsystentCRM.sprawdzGotowoscWierszy(document.querySelector("table")); });
    // Ocena zmieniona w trakcie operacji zatrzymuje partię zamiast ogłaszać pełny sukces.
    await zresetuj(2); await przygotuj("Jan Kowalski\nAnna Nowak");
    await strona.evaluate(() => {
      const oryginal = AsystentCRM.ocenImport;
      AsystentCRM.ocenImport = (osoby, crm) => {
        const wynik = oryginal(osoby, crm);
        if (osoby.length === 1 && osoby[0].firstName === "Anna") wynik[0].stan = "mozliwy";
        return wynik;
      };
      globalThis.przywrocOcene = () => { AsystentCRM.ocenImport = oryginal; };
    });
    await panel.locator("#dodaj-hurtowo").click(); await zakoncz();
    sprawdz.equal(await panel.locator("#postep-importu").getAttribute("data-status-kod"), "IMPORT_FAILED");
    sprawdz.match(await panel.locator("#postep-importu").textContent(), /Dodano 1 z 2.*Pozostało: 1/);
    await strona.evaluate(() => globalThis.przywrocOcene());
    await panel.locator("#ponow-import").click(); await zakoncz();
    sprawdz.equal(await strona.locator("#tab_zak tbody tr").count(), 2);
    const historia = await strona.evaluate(() => JSON.parse(localStorage.getItem("test-pamiec")).asystentHistoria);
    sprawdz.ok(historia.some(wpis => wpis.typ === "Import uczestników" && wpis.bledne === 1));
    sprawdz.ok(!JSON.stringify(historia).includes("Kowalski"));
    await panel.getByText("Ustawienia dodawania uczestników", { exact: true }).click();
    await panel.locator("#domyslna-rola").fill("specjalista"); await panel.locator("#domyslna-rola").dispatchEvent("change");
    sprawdz.equal(await strona.evaluate(() => JSON.parse(localStorage.getItem("test-pamiec")).asystentDomyslneUczestnika.rola), "specjalista");
    sprawdz.equal(await strona.evaluate(() => globalThis.zapisy), 0);
    await strona.evaluate(() => document.querySelectorAll('input:not([type="checkbox"])').forEach(pole => { pole.readOnly = true; }));
    await panel.locator("#kolejnosc").selectOption("nazwisko-imie");
    sprawdz.equal(await strona.evaluate(() => JSON.parse(localStorage.getItem("test-pamiec")).asystentKolejnoscUczestnikow), "nazwisko-imie");
    await przygotuj("Oczekujący Tomasz");
    sprawdz.match(await panel.locator("#oczekujacy-status").textContent(), /oczekujący import 1/);
    await strona.reload(); await przygotujCrm(); await uruchomPanel();
    await panel.locator("#kontynuuj-import").waitFor();
    sprawdz.equal(await panel.locator("#kolejnosc").inputValue(), "nazwisko-imie");
    sprawdz.equal(await strona.locator('input[name="params[imie][]"]').first().inputValue(), "");
    await panel.locator("#kontynuuj-import").click();
    sprawdz.equal(await strona.locator('input[name="params[imie][]"]').first().inputValue(), "");
    await panel.locator("#dodaj-hurtowo").click(); await zakoncz();
    sprawdz.equal(await strona.locator('input[name="params[imie][]"]').first().inputValue(), "Tomasz");
    sprawdz.equal(await strona.locator('input[name="params[sta][]"]').first().inputValue(), "specjalista");
    sprawdz.equal(await strona.evaluate(() => JSON.parse(localStorage.getItem("test-pamiec")).asystentOczekujacyImport), undefined);
    sprawdz.deepEqual(bledy, []);
    console.log("OK: potwierdzony formularz i rotujący link Dodaj, 0/1/wiele wierszy, partie 1/10/50, podwójny klik, niepełne dane, podgląd, dokładne/fuzzy/duplikaty, częściowe pola i wznowienie, cancel, timeout, ustawienia, historia bez danych osób, brak zapisu.");
  } finally { await przegladarka.close(); }
})().catch(blad => { console.error(blad); process.exitCode = 1; });
