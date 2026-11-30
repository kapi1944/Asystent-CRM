"use strict";
const sprawdz = require("node:assert/strict");
const { readFileSync: odczytaj } = require("node:fs");
const { resolve: sciezka } = require("node:path");
const { chromium: silnik } = require(process.env.ASYSTENT_PLAYWRIGHT || "playwright");
const katalog = sciezka(__dirname, "..");
const adres = "https://crm-semper.pl/cmr/wavepanel/szko_term_adm.php";
const formularz = `<form id="forma">
  <input type="hidden" name="params[opc]" value="add"><input type="hidden" name="params[iid]"><input type="hidden" name="params[id]" value="42">
  <div id="picker1"><input id="adm_czas" type="text" name="params[czas1]"></div>
  <div id="picker2"><input id="adm_czas1" type="text" name="params[czas2]" value="29.10.2026"></div>
  <label>Miejscowość <input id="miasto"></label>
  <label>Typ szkolenia <select id="typ"><option value="">Wybierz</option><option value="kod-42">Zamknięte</option><option value="inny">Otwarte</option></select></label>
  <label>Uwagi <textarea id="uwagi">Istniejąca uwaga.\n\nGrupa 1 z 2</textarea></label>
  <label>Trener <select id="trener"><option value="">Wybierz</option><option value="73">Potok</option><option value="74">Potok</option></select></label>
  <input id="klient" value="Wybór użytkownika"><input id="cena" value="50"><input id="kontakt" value="Istniejący kontakt">
  <select id="szablon" name="params[szab1]"><option value="inna">Ręczny szablon</option></select>
</form>`;
const tabela = ["26.10.2026", "", "", "1/2", "Lubuski Urząd Wojewódzki", "Gorzów Wlkp.", "Sala A", "Potok 1400 semper",
  "Zarządzanie", "", "30", "", "", "Kontakt z tabelki", "1400"].join("\t");

(async () => {
  const przegladarka = await silnik.launch({
    executablePath: process.env.ASYSTENT_CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
    args: ["--disable-background-networking", "--disable-component-update", "--host-resolver-rules=MAP * ~NOTFOUND"]
  });
  try {
    const karta = await przegladarka.newPage({ viewport: { width: 1400, height: 1000 } });
    const bledy = [];
    karta.on("pageerror", blad => bledy.push(blad.message));
    await karta.route("**/*", trasa => trasa.request().url() === adres
      ? trasa.fulfill({ contentType: "text/html", body: `<!doctype html><meta charset="utf-8">${formularz}` }) : trasa.abort());
    await karta.goto(adres);
    for (const nazwa of ["testy/biblioteki/jquery.js", "testy/biblioteki/jquery-ui.js", "termin-formularz.js", "kalendarz.js", "kalendarz-crm.js"]) {
      await karta.addScriptTag({ path: sciezka(katalog, nazwa) });
    }
    await karta.evaluate(() => {
      window.zapisyCrm = 0;
      document.addEventListener("submit", zdarzenie => { zdarzenie.preventDefault(); window.zapisyCrm++; });
      HTMLFormElement.prototype.submit = () => { window.zapisyCrm++; };
      HTMLFormElement.prototype.requestSubmit = () => { window.zapisyCrm++; };
      jQuery("#adm_czas, #adm_czas1").datepicker({ dateFormat: "dd.mm.yy" });
      document.dispatchEvent(new CustomEvent("asystent-kalendarz-konfiguracja", { detail: JSON.stringify({
        tryb: "ulepszony", liczbaMiesiecy: 2, uklad: "poziomy",
        lokalizacje: { wyszukiwarkaSzkolen: true, terminOd: true, terminDo: true }
      }) }));
    });

    const sesja = await karta.context().newCDPSession(karta);
    const { frameTree: drzewoRamek } = await sesja.send("Page.getFrameTree");
    const { executionContextId: kontekst } = await sesja.send("Page.createIsolatedWorld", { frameId: drzewoRamek.frame.id, worldName: "Test Asystenta CRM" });
    async function izolowany(kod) {
      const odpowiedz = await sesja.send("Runtime.evaluate", { expression: kod, contextId: kontekst, returnByValue: true, awaitPromise: true });
      if (odpowiedz.exceptionDetails) throw new Error(odpowiedz.result.description);
      return odpowiedz.result.value;
    }
    const styl = ["system-wizualny.css", "panel.css"].map(nazwa => odczytaj(sciezka(katalog, nazwa), "utf8")).join("\n");
    await izolowany(`globalThis.chrome = { runtime: { sendMessage: async () => ({ styl: ${JSON.stringify(styl)} }) },
      storage: { local: { get: async () => ({}), set: async () => { throw Error("Nieoczekiwany zapis danych"); } },
        onChanged: { addListener() {} } } };`);
    for (const nazwa of ["uczestnicy.js", "statusy.js", "zgloszenia.js", "termin-formularz.js", "szkolenia-dopasowania.js", "szkolenia-zamkniete.js",
      "dom.js", "diagnostyka.js", "dokumenty.js", "panel.js"]) {
      await izolowany(odczytaj(sciezka(katalog, nazwa), "utf8"));
    }
    await izolowany("AsystentCRM.gotowoscPanelu.then(() => true)");
    sprawdz.equal(await izolowany("typeof jQuery"), "undefined");
    sprawdz.equal(await izolowany("AsystentFormularzTerminu.rozpoznajNowyTermin().identyfikator"), "42");
    const sekcja = karta.locator("#asystent-crm-panel #szkolenia-z-tabelki");
    await sekcja.locator("summary").first().click();
    await sekcja.locator("#szkolenia-zrodlo").fill(tabela);
    await sekcja.getByRole("button", { name: "Analizuj", exact: true }).click();
    await sekcja.getByText("Wiersz 1 · Gotowy · Zarządzanie").click();
    await sekcja.getByText("Uzupełnij nowy termin w CRM").click();
    sprawdz.match(await sekcja.innerText(), /według nazwiska „Potok”/);
    await sekcja.getByRole("button", { name: "Potwierdzam szkolenie — sprawdź formularz" }).click();
    sprawdz.equal(await karta.locator("#miasto").inputValue(), "");
    sprawdz.equal(await karta.locator("#adm_czas").inputValue(), "");
    await sekcja.getByRole("button", { name: "Uzupełnij wskazane pola" }).click();
    sprawdz.match(await sekcja.innerText(), /Uzupełniono pól: 4/);
    for (const [identyfikator, wartosc] of Object.entries({ adm_czas: "26.10.2026", adm_czas1: "29.10.2026", miasto: "Gorzów Wielkopolski",
      typ: "kod-42", trener: "", klient: "Wybór użytkownika", cena: "50", kontakt: "Istniejący kontakt", szablon: "inna" })) {
      sprawdz.equal(await karta.locator("#" + identyfikator).inputValue(), wartosc);
    }
    sprawdz.equal(await karta.locator("form [data-asystent-auto=true]").count(), 4);
    const uwagi = await karta.locator("#uwagi").inputValue();
    sprawdz.match(uwagi, /^Istniejąca uwaga\.\n\nGrupa 1 z 2/);
    sprawdz.equal(uwagi.match(/Grupa 1 z 2/g).length, 1);
    sprawdz.match(uwagi, /Planowana liczba uczestników: 30/);
    await sekcja.getByRole("button", { name: "Potwierdzam szkolenie — sprawdź formularz" }).click();
    sprawdz.match(await sekcja.innerText(), /Brak zmian do zastosowania/);
    sprawdz.equal(await karta.locator("#uwagi").inputValue(), uwagi);

    const innaGrupa = tabela.split("\t").map((wartosc, indeks) => indeks === 3 ? "2/2" : wartosc).join("\t");
    const karty = sekcja.locator("#szkolenia-wynik > details");
    const zrodlo = sekcja.locator("#szkolenia-zrodlo");
    const analizuj = sekcja.getByRole("button", { name: "Analizuj", exact: true });
    await zrodlo.fill(tabela + "\n" + innaGrupa);
    await analizuj.click();
    sprawdz.equal(await karty.count(), 2);
    const pierwsza = karty.nth(0), druga = karty.nth(1);
    const kluczPierwszej = await pierwsza.getAttribute("data-asystent-sekcja");
    const kluczDrugiej = await druga.getAttribute("data-asystent-sekcja");
    sprawdz.notEqual(kluczPierwszej, kluczDrugiej);
    sprawdz.equal(await pierwsza.evaluate(wezel => wezel.open), true);
    await pierwsza.getByText("Pozostałe dane z tabelki").click();
    await zrodlo.fill(innaGrupa + "\n" + tabela);
    await analizuj.click();
    sprawdz.equal(await pierwsza.getAttribute("data-asystent-sekcja"), kluczDrugiej);
    sprawdz.equal(await pierwsza.evaluate(wezel => wezel.open), false);
    sprawdz.equal(await druga.getAttribute("data-asystent-sekcja"), kluczPierwszej);
    sprawdz.equal(await druga.evaluate(wezel => wezel.open && wezel.querySelector("details").open), true);

    const przygotuj = `AsystentFormularzTerminu.przygotujUzupelnienieTerminu({ data: "2026-10-26", miasto: "Nowe", typ: "Zamknięte", uwagi: "Inne" })`;
    await karta.evaluate(() => { document.querySelector("#typ").value = "inny"; });
    sprawdz.deepEqual(await izolowany(przygotuj + ".operacje.map(operacja => operacja.etykieta)"), ["Uwagi"]);
    const zZastapieniem = przygotuj.replace("uwagi:", "zastap: true, uwagi:");
    sprawdz.deepEqual(await izolowany(zZastapieniem + ".operacje.map(({ etykieta, opisPrzed }) => [etykieta, opisPrzed])"),
      [["Ośrodek", "Gorzów Wielkopolski"], ["Typ szkolenia", "Otwarte"], ["Uwagi", uwagi]]);
    await izolowany(`globalThis.planTestu = ${zZastapieniem}; true`);
    await karta.evaluate(() => { document.querySelector('#typ option[value="kod-42"]').disabled = true; });
    await sprawdz.rejects(izolowany("AsystentFormularzTerminu.uzupelnijTermin(planTestu)"), /dostępne opcje zmieniły się/);
    sprawdz.equal(await karta.locator("#miasto").inputValue(), "Gorzów Wielkopolski");
    await karta.evaluate(() => {
      document.querySelector('#typ option[value="kod-42"]').disabled = false;
      document.querySelector("#typ").value = "kod-42";
    });

    await karta.evaluate(() => { history.replaceState(null, "", "/cmr/wavepanel/szko.php"); });
    await sprawdz.rejects(izolowany(przygotuj), /Otwórz formularz/);
    await karta.evaluate(adres => {
      history.replaceState(null, "", adres);
      document.querySelector('[name="params[opc]"]').value = "edit";
    }, adres);
    await sprawdz.rejects(izolowany(przygotuj), /Otwórz formularz/);
    await karta.evaluate(() => {
      document.querySelector('[name="params[opc]"]').value = "add";
      document.querySelector("#miasto").value = "";
      document.querySelector("#adm_czas").value = "";
      document.querySelector("#adm_czas1").value = "25.10.2026";
    });
    sprawdz.deepEqual(await izolowany(przygotuj + ".operacje.map(operacja => operacja.etykieta)"), ["Ośrodek", "Uwagi"]);
    await izolowany(`globalThis.planTestu = ${przygotuj}; true`);
    await karta.evaluate(() => {
      const pole = document.querySelector("#miasto");
      const forma = pole.form;
      window.zmianyPoWymianie = 0;
      pole.addEventListener("change", () => window.zmianyPoWymianie++);
      pole.addEventListener("input", () => forma.replaceWith(forma.cloneNode(true)), { once: true });
    });
    await sprawdz.rejects(izolowany("AsystentFormularzTerminu.uzupelnijTermin(planTestu)"), /Przerwano uzupełnianie/);
    sprawdz.equal(await karta.evaluate(() => window.zmianyPoWymianie), 0);
    sprawdz.equal(await karta.locator("#uwagi").inputValue(), uwagi);
    await karta.evaluate(() => {
      document.querySelector("#miasto").parentElement.outerHTML = '<label>Ośrodek <select id="osrodek"><option value="99">Brak</option>' +
        '<option value="a">Poznań — Hotel A</option><option value="b">Poznań — Hotel B</option>' +
        '<option value="0">Warszawa</option><option value="gw">Gorzów   Wielkopolski</option></select></label>';
      const pole = document.querySelector("#osrodek");
      window.zdarzeniaOsrodka = [];
      for (const typ of ["input", "change", "asystent-termin-odswiez-wybor"]) {
        pole.addEventListener(typ, zdarzenie => window.zdarzeniaOsrodka.push([zdarzenie.type, pole.value, zdarzenie.bubbles]));
      }
      document.body.insertAdjacentHTML("beforeend", '<form id="inny"><label>Ośrodek <input id="innePole"></label></form>');
    });
    const osrodek = karta.locator("#osrodek");
    const planOsrodka = (miasto, zastap = false) => "AsystentFormularzTerminu.przygotujUzupelnienieTerminu(" +
      JSON.stringify({ data: "2026-10-26", miasto, typ: "Zamknięte", uwagi: "", zastap }) + ")";
    const operacjaOsrodka = miasto => izolowany(planOsrodka(miasto) + '.operacje.find(operacja => operacja.etykieta === "Ośrodek")?.po');
    const komunikatOsrodka = miasto => izolowany(planOsrodka(miasto) + '.komunikaty.find(tekst => tekst.startsWith("Ośrodek"))');
    sprawdz.equal(await operacjaOsrodka("Warszawa"), "0", "Rzeczywiste ID 0 jest dostępne");
    sprawdz.equal(await operacjaOsrodka("   GORZÓW wielkopolski "), "gw");
    sprawdz.equal(await operacjaOsrodka("Hotel"), undefined);
    sprawdz.match(await komunikatOsrodka("Łódź"), /brak zgodnej opcji/);
    sprawdz.equal(await operacjaOsrodka("Poznań"), undefined);
    sprawdz.match(await komunikatOsrodka("Poznań"), /Hotel A.*Hotel B/);
    await karta.evaluate(() => { document.querySelector('#osrodek option[value="b"]').disabled = true; });
    sprawdz.equal(await operacjaOsrodka("Poznań"), "a");
    await izolowany("globalThis.planOsrodka = " + planOsrodka("Poznań") + "; true");
    await karta.evaluate(() => { document.querySelector('#osrodek option[value="b"]').disabled = false; });
    await sprawdz.rejects(izolowany("AsystentFormularzTerminu.uzupelnijTermin(planOsrodka)"), /dostępne opcje zmieniły się/);
    sprawdz.equal(await osrodek.inputValue(), "99");
    await izolowany("AsystentFormularzTerminu.uzupelnijTermin(" + planOsrodka("Warszawa") + ")");
    sprawdz.equal(await osrodek.inputValue(), "0");
    sprawdz.deepEqual(await karta.evaluate(() => window.zdarzeniaOsrodka), [
      ["input", "0", true], ["change", "0", true], ["asystent-termin-odswiez-wybor", "0", true]
    ]);
    sprawdz.equal(await operacjaOsrodka("Poznań — Hotel B"), undefined);
    sprawdz.match(await komunikatOsrodka("Poznań — Hotel B"), /Warszawa.*Zachowano/);
    await izolowany("AsystentFormularzTerminu.uzupelnijTermin(" + planOsrodka("Poznań — Hotel B", true) + ")");
    sprawdz.equal(await osrodek.inputValue(), "b");

    const panel = karta.locator("#asystent-crm-panel");
    const diagnostyka = panel.locator("#narzedzia-diagnostyczne");
    if (!await diagnostyka.evaluate(wezel => wezel.open)) await diagnostyka.locator(":scope > summary").click();
    const importer = panel.locator("#importer");
    if (!await importer.evaluate(wezel => wezel.open)) await importer.locator(":scope > summary").click();
    await importer.locator("#zakres").selectOption("zgloszenie");
    await importer.locator("#wiadomosc").fill("Dane szkolenia:\nLokalizacja: Poznań");
    await importer.locator("#parsuj").click();
    await importer.locator("#przygotuj").click();
    sprawdz.match(await importer.locator("#przypisania").innerText(), /Hotel A.*Hotel B/);
    sprawdz.equal(await importer.locator(".przypisanie input[type=checkbox]").isDisabled(), true);
    await importer.locator("#wiadomosc").fill("Dane szkolenia:\nMiejscowość: GORZÓW  wielkopolski");
    await importer.locator("#parsuj").click();
    await importer.locator("#przygotuj").click();
    sprawdz.match(await importer.locator("#przypisania").innerText(), /Obecnie: Poznań.*Propozycja: Gorzów/);
    const zgoda = importer.locator(".przypisanie input[type=checkbox]");
    sprawdz.equal(await zgoda.isChecked(), false);
    sprawdz.equal(await osrodek.inputValue(), "b");
    await zgoda.check();
    await importer.locator("#wypelnij").click();
    sprawdz.equal(await osrodek.inputValue(), "gw");
    sprawdz.equal(await karta.locator("#innePole").inputValue(), "");
    sprawdz.equal(await karta.evaluate(() => window.zapisyCrm), 0);
    sprawdz.deepEqual(bledy, []);
    console.log("OK: panel i osobne światy, nowy termin, data, ochrona zakresu, typ i miejscowość, Uwagi, ręczny wybór i przerwanie po wymianie formularza.");
  } finally { await przegladarka.close(); }
})().catch(blad => { console.error(blad); process.exitCode = 1; });
