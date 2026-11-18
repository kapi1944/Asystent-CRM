"use strict";
const sprawdz = require("node:assert/strict");
const sciezka = require("node:path");
const { chromium: silnik } = require(process.env.ASYSTENT_PLAYWRIGHT || "playwright");

(async () => {
  const przegladarka = await silnik.launch({ executablePath: process.env.ASYSTENT_CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
    args: ["--disable-background-networking", "--disable-component-update", "--host-resolver-rules=MAP * ~NOTFOUND"] });
  try {
    const strona = await przegladarka.newPage();
    const bledy = [];
    strona.on("pageerror", blad => bledy.push(blad.message));
    await strona.route("**/*", trasa => trasa.fulfill({ contentType: "text/html; charset=utf-8", body: `<!doctype html>
      <form id="forma"><table id="tab_zak"><thead><tr><th>Lp.</th><th>Imię</th><th>Nazwisko</th><th>Stanowisko</th><th>Kierownik</th><th>Telefon 1</th><th>Telefon 2</th><th>E-mail</th><th>Wiersze</th></tr></thead><tbody></tbody></table>
      <button type="submit">Zapisz</button></form>` }));
    await strona.goto("https://crm-semper.pl/cmr/wavepanel/klient_os_adm_all.php?id=1");
    await strona.evaluate(() => {
      globalThis.chrome = { storage: { local: { get: async () => ({}), set: async () => {}, remove: async () => {} } } };
      globalThis.klikniecia = 0;
      globalThis.zapisy = 0;
      document.querySelector("form").onsubmit = zdarzenie => { zdarzenie.preventDefault(); globalThis.zapisy++; };
      globalThis.dodajWiersz = () => {
        const wiersz = document.querySelector("tbody").insertRow();
        wiersz.insertCell().textContent = "1";
        for (const nazwa of ["imie", "nazwisko", "sta", "kie", "tel1", "tel2", "mail"]) {
          const pole = document.createElement("input");
          pole.name = `params[${nazwa}][]`;
          pole.type = nazwa === "kie" ? "checkbox" : "text";
          if (["imie", "nazwisko", "sta", "tel1"].includes(nazwa)) pole.required = true;
          wiersz.insertCell().append(pole);
        }
        const przycisk = document.createElement("a");
        przycisk.href = "#";
        przycisk.className = "add";
        przycisk.title = "Dodaj wiersz";
        przycisk.textContent = "Dodaj";
        przycisk.onclick = zdarzenie => {
          zdarzenie.preventDefault();
          globalThis.klikniecia++;
          setTimeout(() => { przycisk.hidden = true; globalThis.dodajWiersz(); }, 30);
        };
        wiersz.insertCell().append(przycisk);
        return wiersz;
      };
      globalThis.dodajWiersz();
    });
    await strona.addScriptTag({ path: sciezka.resolve(__dirname, "..", "uczestnicy.js") });
    await strona.evaluate(() => {
      AsystentCRM.parsujListe = AsystentCRM.rozwiazKolejnosc = () => { throw new Error("Wywołano parser normalnego uczestnika"); };
    });
    await require("./style.cjs")(strona);
    for (const nazwa of ["statusy.js", "zgloszenia.js", "dom.js", "diagnostyka.js", "dokumenty.js", "panel.js"]) await strona.addScriptTag({ path: sciezka.resolve(__dirname, "..", nazwa) });
    await strona.addStyleTag({ path: sciezka.resolve(__dirname, "..", "wyroznienia.css") });
    const panel = strona.locator("#asystent-crm-panel");
    const akcja = panel.locator("#pusty-uczestnik");
    await strona.evaluate(() => {
      globalThis.zdarzenia = [];
      for (const rodzaj of ["input", "change"]) document.querySelector("#tab_zak").addEventListener(rodzaj, zdarzenie => globalThis.zdarzenia.push(zdarzenie.type));
    });
    await akcja.click();
    await akcja.isEnabled();
    const odczytaj = () => strona.locator("#tab_zak tbody tr").evaluateAll(wiersze => wiersze.map(wiersz => [...wiersz.querySelectorAll("input")].map(pole => pole.type === "checkbox" ? pole.checked : pole.value)));
    sprawdz.equal(await panel.locator("#liczba-pustych").inputValue(), "1");
    // Obecny model techniczny wpisuje także e-mail zastępczy; parser list nie bierze w tym udziału.
    const dane = ["______________________________________________", " ", "pracownik", false, "111111111", "111111111", "test@test.pl"];
    sprawdz.deepEqual(await odczytaj(), [dane]);
    sprawdz.equal((await odczytaj())[0][1].length, 1);
    sprawdz.equal(await strona.evaluate(() => globalThis.klikniecia), 0);
    sprawdz.equal(await strona.locator("td.asystent-crm-autofill-komorka").count(), 6);
    sprawdz.equal(await strona.locator("tr.asystent-crm-autofill-komorka, th.asystent-crm-autofill-komorka").count(), 0);
    sprawdz.deepEqual(await strona.locator("tbody tr").evaluate(wiersz => [wiersz.style.background, wiersz.style.border, wiersz.style.boxShadow]), ["", "", ""]);
    sprawdz.equal(await strona.locator("td.asystent-crm-autofill-komorka").first().evaluate(komorka => getComputedStyle(komorka).backgroundColor), "rgb(230, 244, 223)");
    sprawdz.equal(await strona.evaluate(() => document.querySelector("form").checkValidity()), true);
    sprawdz.equal(await strona.evaluate(() => new FormData(document.querySelector("form")).get("params[nazwisko][]")), " ");
    sprawdz.deepEqual(await strona.evaluate(() => globalThis.zdarzenia), []);
    await akcja.click();
    await strona.waitForFunction(() => document.querySelectorAll('#tab_zak input[name="params[nazwisko][]"]').length === 2 && [...document.querySelectorAll('#tab_zak input[name="params[nazwisko][]"]')].every(pole => pole.value === " "));
    sprawdz.deepEqual(await odczytaj(), [dane, dane]);
    sprawdz.equal(await strona.evaluate(() => globalThis.klikniecia), 1);
    await strona.locator('input[name="params[tel1][]"]').first().fill("222222222");
    sprawdz.equal(await strona.locator("td.asystent-crm-autofill-komorka").count(), 11);
    sprawdz.equal(await strona.locator('input[name="params[tel1][]"]').first().evaluate(pole => pole.dataset.asystentAuto), undefined);
    sprawdz.equal(await strona.locator('input[name="params[sta][]"]').first().evaluate(pole => pole.closest("td").classList.contains("asystent-crm-autofill-komorka")), true);
    await strona.evaluate(() => {
      document.querySelector("tbody").replaceChildren();
      const wiersz = globalThis.dodajWiersz();
      wiersz.querySelector('[name="params[imie][]"]').value = "Jan";
      wiersz.querySelector('[name="params[nazwisko][]"]').value = "Kowalski";
    });
    await akcja.click();
    await strona.waitForFunction(() => document.querySelectorAll("tbody tr").length === 2 && document.querySelectorAll('input[name="params[nazwisko][]"]')[1].value === " ");
    sprawdz.deepEqual((await odczytaj())[0].slice(0, 2), ["Jan", "Kowalski"]);
    const komunikat = await strona.evaluate(async () => {
      document.querySelector("a.add:not([hidden])").onclick = zdarzenie => zdarzenie.preventDefault();
      try { await AsystentCRM.wstawPustegoUczestnika({}, 40); } catch (blad) { return blad.message; }
    });
    sprawdz.match(komunikat, /Timeout/);
    const ponowienie = await strona.evaluate(async () => {
      const przed = globalThis.klikniecia;
      try { await AsystentCRM.wstawPustegoUczestnika({}, 40); }
      catch (blad) { return { komunikat: blad.message, klikniecia: globalThis.klikniecia - przed }; }
    });
    sprawdz.match(ponowienie.komunikat, /nie zostało potwierdzone/);
    sprawdz.equal(ponowienie.klikniecia, 0);
    await strona.evaluate(() => { globalThis.dodajWiersz(); AsystentCRM.sprawdzGotowoscWierszy(document.querySelector("table")); });
    sprawdz.equal(await strona.evaluate(() => globalThis.zapisy), 0);
    sprawdz.deepEqual(bledy, []);
    // Ręczne dane kontaktowe w wierszu bez nazwy również są chronione.
    await strona.evaluate(() => {
      document.querySelector("tbody").replaceChildren();
      const wiersz = globalThis.dodajWiersz();
      wiersz.querySelector('[name="params[mail][]"]').value = "prawdziwy@example.pl";
    });
    await akcja.click();
    await strona.waitForFunction(() => document.querySelectorAll('input[name="params[nazwisko][]"]')[1]?.value === " ");
    sprawdz.equal((await odczytaj())[0][6], "prawdziwy@example.pl");
    // Wiersz zawierający wyłącznie oznaczone wartości domyślne jest dostępny.
    await strona.evaluate(() => {
      document.querySelector("tbody").replaceChildren();
      const wiersz = globalThis.dodajWiersz();
      AsystentCRM.wpiszWartosc(wiersz.querySelector('[name="params[sta][]"]'), "pracownik");
    });
    const przed = await strona.evaluate(() => globalThis.klikniecia);
    await akcja.click();
    sprawdz.deepEqual(await odczytaj(), [dane]);
    sprawdz.equal(await strona.evaluate(() => globalThis.klikniecia), przed);
    // Techniczny rekord nie trafia do parsera podczas odczytu tabeli importera.
    sprawdz.deepEqual(await strona.evaluate(() => AsystentCRM.odczytajUczestnikow(AsystentCRM.znajdzTabele().find(opis => opis.tabela.id === "tab_zak"), 1, 2, true)), []);
    await strona.evaluate(() => {
      const pole = document.querySelector('[name="params[kie][]"]');
      pole.checked = true;
      AsystentCRM.wpiszWartosc(pole, false);
    });
    sprawdz.equal(await strona.locator('#tab_zak input[type="checkbox"]').evaluate(pole => pole.closest("td").classList.contains("asystent-crm-autofill-komorka")), true);
    await strona.locator('#tab_zak input[type="checkbox"]').check();
    sprawdz.equal(await strona.locator('#tab_zak input[type="checkbox"]').evaluate(pole => pole.closest("td").classList.contains("asystent-crm-autofill-komorka")), false);
    sprawdz.equal(await strona.locator("td.asystent-crm-autofill-komorka").count(), 6);
    await strona.locator('#tab_zak input[type="checkbox"]').uncheck();
    const licznik = panel.locator("#liczba-pustych");
    const przygotujListe = async (liczba = 0) => strona.evaluate(liczba => {
      document.querySelector("tbody").replaceChildren();
      for (let indeks = 0; indeks < liczba; indeks++) {
        const wiersz = globalThis.dodajWiersz();
        wiersz.querySelector('[name="params[imie][]"]').value = "Jan";
        wiersz.querySelector('[name="params[nazwisko][]"]').value = `Kowalski ${indeks}`;
        wiersz.querySelector("a.add").hidden = true;
      }
      globalThis.dodajWiersz();
    }, liczba);
    for (const liczba of [5, 10, 20, 50, 100]) {
      await przygotujListe();
      await licznik.fill(String(liczba));
      if (liczba === 5) await licznik.press("Enter");
      else await akcja.click();
      await strona.waitForFunction(liczba => document.querySelectorAll('tr[data-asystent-zrodlo="pusty-uczestnik"]').length === liczba, liczba, { timeout: 60000 });
      await akcja.waitFor({ state: "visible" });
      sprawdz.deepEqual(await odczytaj(), Array.from({ length: liczba }, () => dane));
      sprawdz.equal(await licznik.inputValue(), String(liczba));
      sprawdz.match(await panel.locator("#alert").getAttribute("title"), new RegExp(`Dodano ${liczba} pustych`));
      sprawdz.equal(await strona.evaluate(() => new FormData(document.querySelector("form")).getAll("params[nazwisko][]").length), liczba);
      sprawdz.equal(await strona.locator("td.asystent-crm-autofill-komorka").count(), liczba * 6);
    }
    await przygotujListe(10);
    const istniejace = (await odczytaj()).slice(0, 10);
    await licznik.fill("50");
    await akcja.click();
    await strona.waitForFunction(() => document.querySelectorAll('tr[data-asystent-zrodlo="pusty-uczestnik"]').length === 50, null, { timeout: 60000 });
    sprawdz.equal((await odczytaj()).length, 60);
    sprawdz.deepEqual((await odczytaj()).slice(0, 10), istniejace);
    sprawdz.deepEqual((await odczytaj()).slice(10), Array.from({ length: 50 }, () => dane));
    for (const wartosc of ["0", "-1", "2.5", "", "101"]) {
      await licznik.fill(wartosc);
      await akcja.click();
      sprawdz.match(await panel.locator("#alert").innerText(), /całkowitą.*od 1 do 100/);
      sprawdz.equal((await odczytaj()).length, 60);
      sprawdz.equal(await licznik.inputValue(), wartosc);
    }
    for (const wartosc of [NaN, "tekst", Infinity]) {
      sprawdz.match(await strona.evaluate(async wartosc => {
        try { await AsystentCRM.wstawPustegoUczestnika({}, 40, wartosc); } catch (blad) { return blad.message; }
      }, wartosc), /całkowitą.*od 1 do 100/);
    }
    // Drugie uruchomienie w trakcie operacji nie dodaje kolejnej partii.
    await przygotujListe();
    await licznik.fill("5");
    await akcja.evaluate(przycisk => { przycisk.click(); przycisk.click(); });
    sprawdz.equal(await akcja.isDisabled(), true);
    await strona.waitForFunction(() => document.querySelectorAll('tr[data-asystent-zrodlo="pusty-uczestnik"]').length === 5);
    sprawdz.equal((await odczytaj()).length, 5);
    // Anulowanie w czasie tworzenia wierszy nie wpisuje danych; wznowienie używa tych samych pustych wierszy.
    await przygotujListe(); await licznik.fill("5");
    await akcja.click(); await panel.locator("#anuluj-import").click();
    await strona.waitForFunction(() => document.querySelector("#asystent-crm-panel").shadowRoot.querySelector("#anuluj-import").hidden);
    await strona.waitForTimeout(100);
    sprawdz.equal((await odczytaj()).every(rekord => rekord[0] === ""), true);
    await akcja.click();
    await strona.waitForFunction(() => document.querySelectorAll('tr[data-asystent-zrodlo="pusty-uczestnik"]').length === 5);
    sprawdz.equal((await odczytaj()).length, 5);
    // Nieudane utworzenie całej partii nie wpisuje części danych.
    await przygotujListe();
    const bladPartii = await strona.evaluate(async () => {
      document.querySelector("a.add").onclick = zdarzenie => zdarzenie.preventDefault();
      try { await AsystentCRM.wstawPustegoUczestnika({}, 40, 5); } catch (blad) { return blad.message; }
    });
    sprawdz.match(bladPartii, /Timeout/);
    await strona.evaluate(() => { globalThis.dodajWiersz(); AsystentCRM.sprawdzGotowoscWierszy(document.querySelector("table")); });
    sprawdz.equal((await odczytaj())[0][0], "");
    // Awaria zapisu w drugiej osobie przywraca dane całej partii.
    await przygotujListe();
    const bladZapisu = await strona.evaluate(async () => {
      document.querySelector("a.add").hidden = true;
      globalThis.dodajWiersz();
      const prototyp = HTMLInputElement.prototype;
      const opis = Object.getOwnPropertyDescriptor(prototyp, "value");
      const drugieImie = document.querySelectorAll('[name="params[imie][]"]')[1];
      let przerwano = false;
      Object.defineProperty(prototyp, "value", { ...opis, set(wartosc) {
        if (this === drugieImie && wartosc.startsWith("_") && !przerwano) { przerwano = true; throw new Error("Test awarii zapisu"); }
        opis.set.call(this, wartosc);
      } });
      try { await AsystentCRM.wstawPustegoUczestnika({}, 40, 2); }
      catch (blad) { return blad.message; }
      finally { Object.defineProperty(prototyp, "value", opis); }
    });
    sprawdz.equal(bladZapisu, "Test awarii zapisu");
    sprawdz.deepEqual(await odczytaj(), Array.from({ length: 2 }, () => ["", "", "", false, "", "", ""]));
    sprawdz.equal(await strona.locator("[data-asystent-auto], [data-asystent-zrodlo], td.asystent-crm-autofill-komorka").count(), 0);
    await przygotujListe();
    // Niepotwierdzone przywrócenie pól blokuje kolejną partię, zamiast ryzykować duplikację.
    await strona.evaluate(() => { document.querySelector("a.add").hidden = true; globalThis.dodajWiersz(); });
    const niepewny = await strona.evaluate(async () => {
      const pola = document.querySelectorAll('[name="params[imie][]"]');
      const opis = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value");
      Object.defineProperty(HTMLInputElement.prototype, "value", { ...opis, set(wartosc) {
        if (this === pola[1] && wartosc.startsWith("_")) throw new Error("Awaria drugiego rekordu");
        if (this === pola[0] && wartosc === "") return;
        opis.set.call(this, wartosc);
      } });
      try { await AsystentCRM.wstawPustegoUczestnika({}, 40, 2); } catch {}
      finally { Object.defineProperty(HTMLInputElement.prototype, "value", opis); }
      try { await AsystentCRM.wstawPustegoUczestnika({}, 40, 2); } catch (blad) { return blad.message; }
    });
    sprawdz.match(niepewny, /Nie potwierdzono przywrócenia/);
    sprawdz.equal((await odczytaj()).length, 2);
    await strona.evaluate(() => { const tabela = document.querySelector("table"); tabela.replaceWith(tabela.cloneNode(true)); });
    await przygotujListe();
    const bladKontekstu = await strona.evaluate(async () => {
      document.querySelector("a.add").onclick = zdarzenie => {
        zdarzenie.preventDefault();
        setTimeout(() => {
          history.pushState({}, "", "?id=inny-termin");
          globalThis.dodajWiersz();
        }, 20);
      };
      try { await AsystentCRM.wstawPustegoUczestnika({}, 1000, 2); }
      catch (blad) { return blad.message; }
    });
    sprawdz.match(bladKontekstu, /Zmieniono widok CRM|Anulowano import/);
    sprawdz.deepEqual(await odczytaj(), Array.from({ length: 2 }, () => ["", "", "", false, "", "", ""]));
    console.log("OK: zmiana terminu podczas oczekiwania na wiersz nie wpisuje danych do zachowanej tabeli");
    await licznik.fill("50");
    await strona.setViewportSize({ width: 360, height: 800 });
    sprawdz.equal(await panel.locator("#pusta-partia").evaluate(element => element.scrollWidth <= element.clientWidth), true);
    const podglad = sciezka.join(require("node:os").tmpdir(), "asystent-pusta-partia.png");
    await strona.screenshot({ path: podglad, fullPage: true });
    console.log(`Podgląd: ${podglad}`);
    await strona.evaluate(() => history.pushState({}, "", "/cmr/wavepanel/inna.php"));
    await akcja.waitFor({ state: "hidden" });
    sprawdz.equal(await strona.evaluate(() => AsystentCRM.formularzDodajWielu()), null);
    console.log("OK: partie 1/5/10/20/50/100, 10+50, Enter, zachowanie liczby, walidacja, blokada ponownego uruchomienia, błąd partii, FormData bez utraty duplikatów, surowa spacja, e-mail zastępczy, ochrona istniejących danych, jasnozielone komórki, wąski panel, brak parsera i zapisu.");
  } finally { await przegladarka.close(); }
})().catch(blad => { console.error(blad); process.exitCode = 1; });
