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
          if (["imie", "nazwisko", "sta", "tel1", "mail"].includes(nazwa)) pole.required = true;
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
    for (const nazwa of ["zgloszenia.js", "dom.js", "diagnostyka.js", "dokumenty.js", "panel.js"]) await strona.addScriptTag({ path: sciezka.resolve(__dirname, "..", nazwa) });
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
    sprawdz.deepEqual(await strona.evaluate(() => globalThis.zdarzenia), Array.from({ length: 6 }, () => ["input", "change"]).flat());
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
    sprawdz.equal(komunikat, "CRM nie utworzył nowego wiersza uczestnika.");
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
    await strona.screenshot({ path: sciezka.resolve(__dirname, "pusty-uczestnik-podglad.png"), fullPage: true });
    await strona.evaluate(() => history.pushState({}, "", "/cmr/wavepanel/inna.php"));
    await akcja.waitFor({ state: "hidden" });
    sprawdz.equal(await strona.evaluate(() => AsystentCRM.formularzDodajWielu()), null);
    console.log("OK: pusty wiersz, surowa spacja, natywne dodawanie i observer panelu, dwa rekordy, ochrona prawdziwych danych, brak parsera i zapisu, zdarzenia, walidacja/FormData, tło tylko td, ręczna edycja, timeout.");
  } finally { await przegladarka.close(); }
})().catch(blad => { console.error(blad); process.exitCode = 1; });
