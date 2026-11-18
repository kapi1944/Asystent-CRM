"use strict";
// Rzeczywiste MV3, syntetyczny CRM i lokalne odpowiedzi jQuery AJAX; bez sieci.
const sprawdz = require("node:assert/strict");
const pliki = require("node:fs");
const sciezka = require("node:path");
const { chromium: silnik } = require(process.env.ASYSTENT_PLAYWRIGHT || "playwright");
const { normalizujKonfiguracje } = require("../opiekunowie-ustawienia.js");
const katalog = sciezka.resolve(__dirname, "..");
const profil = pliki.mkdtempSync(sciezka.join(__dirname, ".profil-opiekunowie-"));
const mapowanie = { dawid: "test-dawid", iza: "test-iza", kamila: "test-kamila", kasia: "Katarzyna Rohde-Buraczek" };
const formularz = `<form id="filtry" action="/cmr/wavepanel/szko.php">
<label>Rodzaj szkolenia<select name="rodzaj"><option value="wszystkie">Wszystkie szkolenia</option></select></label>
<label>Termin od<input name="od" value="2026-10-22"></label><label>Termin do<input name="do" value="2026-12-31"></label>
<label>Obszar tematyczny<select name="obszar"><option value="test-obszar">Obszar testowy</option></select></label>
<label>Status szkolenia<select name="status"><option value="zamkniete">Zamknięte</option></select></label>
<label>Trener<select name="trener"><option value="test-trener">Trener testowy</option></select></label>
<label>Ośrodek<select name="osrodek"><option value="test-osrodek">Ośrodek testowy</option></select></label>
<label for="opiekun">Opiekun</label><select name="opiekun" id="opiekun"><option value="0">Wszyscy opiekunowie</option>
<option value="test-dawid">Dawid Chyła</option><option value="test-iza">Izabela Czugała</option>
<option value="test-kamila">Kamila Zaremba</option><option value="test-kasia">Katarzyna Rohde-Buraczek</option>
<option value="test-inny">Inny opiekun testowy</option></select><div class="chosen-container" hidden></div>
<div class="akcje"><button type="reset" id="czysc">Czyść</button><button type="submit" id="szukaj">Szukaj</button></div></form>`;
const dokument = `<!doctype html><meta charset="utf-8"><style>
body{font:13px Arial;margin:10px}#filtry{width:210px}label{display:block;margin-top:5px}select,input{box-sizing:border-box;width:100%}.akcje{margin-top:5px}
</style><h1>Szkolenia — test lokalny</h1>${formularz}<output id="wyniki"></output>
<script src="/testy/biblioteki/jquery.js"></script><script>
globalThis.wyszukiwania=[]; globalThis.autoSzukaj=false; globalThis.natywne=false; globalThis.odtwarzajFormularz=false; globalThis.zmiany=0; globalThis.aktualizacje=0;
document.addEventListener('submit', zdarzenie => {
  if (natywne) return;
  zdarzenie.preventDefault();
  if (zdarzenie.target.id === 'filtry') wyszukaj();
});
function wyszukaj() {
  const dane = jQuery('#filtry').serialize();
  wyszukiwania.push(dane);
  jQuery.getJSON('/cmr/wavepanel/szko.php?wyniki=1&'+dane).done(wynik => {
    document.getElementById('wyniki').textContent=wynik.opiekun;
    if (odtwarzajFormularz) {
      const stary=document.getElementById('filtry'); const nowy=stary.cloneNode(true);
      nowy.querySelectorAll('.asystent-opiekunowie').forEach(element=>element.remove());
      nowy.querySelector('#opiekun').value=wynik.opiekun; stary.replaceWith(nowy);
    }
  });
}
jQuery(document).on('change', '#opiekun', () => { zmiany++; if(autoSzukaj) wyszukaj(); });
jQuery(document).on('chosen:updated', '#opiekun', () => { aktualizacje++; });
jQuery('#opiekun').data('chosen', {});
</script>`;
(async () => {
  sprawdz.deepEqual(normalizujKonfiguracje().mapowanie, { dawid: "Dawid Chyła", iza: "Izabela Czugała", kamila: "Kamila Zaremba", kasia: "Katarzyna Rohde-Buraczek" });
  sprawdz.equal(normalizujKonfiguracje({ wlaczone: false }).wlaczone, false);
  let kontekst;
  const bledy = [];
  let aktywne = 0;
  let maksymalne = 0;
  let opoznienie = 80;
  try {
    kontekst = await silnik.launchPersistentContext(profil, {
      executablePath: process.env.ASYSTENT_CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
      ignoreDefaultArgs: ["--disable-extensions"], args: ["--enable-unsafe-extension-debugging", "--disable-background-networking", "--disable-component-update", "--host-resolver-rules=MAP * ~NOTFOUND"]
    });
    await kontekst.route("https://**/*", async trasa => {
      const adres = new URL(trasa.request().url());
      if (adres.pathname === "/testy/biblioteki/jquery.js") return trasa.fulfill({ contentType: "text/javascript", body: pliki.readFileSync(sciezka.join(__dirname, "biblioteki/jquery.js")) });
      if (adres.searchParams.has("wyniki")) {
        aktywne++; maksymalne = Math.max(maksymalne, aktywne);
        await new Promise(zakoncz => setTimeout(zakoncz, opoznienie));
        aktywne--;
        return trasa.fulfill({ contentType: "application/json", body: JSON.stringify({ opiekun: adres.searchParams.get("opiekun") }) });
      }
      return trasa.fulfill({ contentType: "text/html", body: dokument });
    });
    const sesja = await kontekst.browser().newBrowserCDPSession();
    const rozszerzenie = await sesja.send("Extensions.loadUnpacked", { path: katalog });
    const robotnik = kontekst.serviceWorkers()[0] || await kontekst.waitForEvent("serviceworker");
    const opcje = await kontekst.newPage();
    opcje.on("pageerror", blad => bledy.push(blad.message));
    await opcje.goto(`chrome-extension://${rozszerzenie.id}/ustawienia.html`);
    await opcje.waitForFunction(() => !document.getElementById("wybory-opiekunow").disabled);
    sprawdz.equal(await opcje.locator("#opiekunowie-wlaczone").isChecked(), true);
    const karta = await kontekst.newPage();
    karta.on("pageerror", blad => bledy.push(blad.message));
    await karta.goto("https://crm-semper.pl/cmr/wavepanel/szko.php");
    const przycisk = klucz => karta.locator(`.asystent-opiekunowie button[data-opiekun="${klucz}"]`);
    await przycisk("kasia").waitFor();
    sprawdz.equal(await przycisk("dawid").isEnabled(), true);
    sprawdz.equal(await przycisk("kasia").isEnabled(), true);
    for (const klucz of ['dawid', 'iza', 'kamila', 'kasia']) {
      sprawdz.equal(await przycisk(klucz).isEnabled(), true);
      sprawdz.equal(await przycisk(klucz).getAttribute('title'), normalizujKonfiguracje().mapowanie[klucz]);
    }
    for (const [klucz, wartosc] of Object.entries(mapowanie)) await opcje.locator("#opiekun-" + klucz).fill(wartosc);
    await opcje.locator("#zapisz-opiekunow").click();
    await karta.waitForFunction(() => !document.querySelector('[data-opiekun="dawid"]').disabled);
    for (const [klucz, wartosc] of Object.entries(mapowanie)) {
      const oczekiwany = klucz === "kasia" ? "test-kasia" : wartosc;
      const liczbaPrzed = await karta.evaluate(() => wyszukiwania.length);
      await przycisk(klucz).click();
      await karta.waitForFunction(wartosc => document.getElementById("wyniki").textContent === wartosc && !jQuery.active, oczekiwany);
      sprawdz.equal(await karta.locator("#opiekun").inputValue(), oczekiwany);
      sprawdz.equal(await przycisk(klucz).getAttribute("aria-pressed"), "true");
      sprawdz.equal(await karta.evaluate(() => wyszukiwania.length), liczbaPrzed + 1);
      const dane = new URLSearchParams(await karta.evaluate(() => wyszukiwania.at(-1)));
      sprawdz.equal(dane.get("status"), "zamkniete");
      sprawdz.equal(dane.get("od"), "2026-10-22");
      sprawdz.equal(dane.get("do"), "2026-12-31");
      sprawdz.equal(dane.get("rodzaj"), "wszystkie");
      sprawdz.equal(dane.get("obszar"), "test-obszar");
      sprawdz.equal(dane.get("trener"), "test-trener");
      sprawdz.equal(dane.get("osrodek"), "test-osrodek");
    }
    console.log("PASS 1–5: cztery dokładne mapowania, jedno automatyczne wyszukiwanie i zachowanie pozostałych filtrów");
    sprawdz.equal(await karta.evaluate(() => zmiany), 4);
    sprawdz.equal(await karta.evaluate(() => aktualizacje), 4);
    await karta.locator("#opiekun").selectOption("test-dawid");
    sprawdz.equal(await przycisk("dawid").getAttribute("aria-pressed"), "true");
    await karta.evaluate(() => jQuery('#opiekun').val('test-iza').trigger('change'));
    sprawdz.equal(await przycisk("iza").getAttribute("aria-pressed"), "true");
    await karta.locator("#opiekun").selectOption("test-inny");
    sprawdz.equal(await karta.locator('.asystent-opiekunowie [aria-pressed="true"]').count(), 0);
    await karta.locator("#opiekun").selectOption("test-kasia");
    await karta.locator("#czysc").click();
    await karta.waitForFunction(() => !document.querySelector('.asystent-opiekunowie [aria-pressed="true"]'));
    console.log("PASS 6–7: ręczna zmiana natywna i jQuery, obcy opiekun oraz Czyść/reset");
    for (let numer = 0; numer < 3; numer++) {
      await karta.evaluate(() => {
        const stary = document.getElementById('filtry'); stary.replaceWith(stary.cloneNode(true));
        AsystentOpiekunowieCRM.podlacz();
      });
      await karta.waitForFunction(() => document.querySelectorAll('.asystent-opiekunowie').length === 1);
    }
    sprawdz.equal(await karta.locator(".asystent-opiekunowie button").count(), 4);
    console.log("PASS 8: wymiana i klonowanie formularza bez duplikatów");
    let liczbaPrzed = await karta.evaluate(() => wyszukiwania.length);
    await karta.evaluate(() => ['dawid','iza','kamila'].forEach(klucz => document.querySelector('[data-opiekun="'+klucz+'"]').click()));
    await karta.waitForFunction(() => document.getElementById('wyniki').textContent === 'test-kamila' && !jQuery.active);
    sprawdz.equal(await karta.evaluate(() => wyszukiwania.length), liczbaPrzed + 1);
    opoznienie = 700;
    await przycisk("dawid").click();
    await karta.waitForFunction(() => jQuery.active === 1);
    await karta.evaluate(() => { odtwarzajFormularz = true; document.querySelector('[data-opiekun="iza"]').click(); document.querySelector('[data-opiekun="kamila"]').click(); });
    await karta.waitForFunction(() => document.getElementById('wyniki').textContent === 'test-kamila' && !jQuery.active && document.getElementById('opiekun').value === 'test-kamila');
    sprawdz.equal(maksymalne, 1);
    await karta.evaluate(() => { odtwarzajFormularz = false; });
    opoznienie = 80;
    console.log("PASS 9: ostatni szybki wybór wygrywa, także podczas AJAX i wymiany formularza; najwyżej jedno żądanie naraz");
    liczbaPrzed = await karta.evaluate(() => wyszukiwania.length);
    await karta.locator('#opiekun option[value="test-dawid"]').evaluate(opcja => opcja.remove());
    await karta.waitForFunction(() => document.querySelector('[data-opiekun="dawid"]').disabled);
    await karta.evaluate(() => document.querySelector('[data-opiekun="dawid"]').click());
    sprawdz.equal(await karta.evaluate(() => wyszukiwania.length), liczbaPrzed);
    await karta.locator('#opiekun option[value="test-iza"]').evaluate(opcja => opcja.after(opcja.cloneNode(true)));
    await karta.waitForFunction(() => document.querySelector('[data-opiekun="iza"]').disabled);
    console.log("PASS 10: brak i duplikacja opcji bez wyszukiwania niewłaściwej osoby");
    await karta.locator('#opiekun option[value="test-kasia"]').evaluate(opcja => {
      const kopia = opcja.cloneNode(true); kopia.value = 'test-kasia-druga'; opcja.after(kopia);
    });
    await karta.waitForFunction(() => document.querySelector('[data-opiekun="kasia"]').disabled);
    await karta.locator('#opiekun option[value="test-kasia-druga"]').evaluate(opcja => opcja.remove());
    await karta.waitForFunction(() => !document.querySelector('[data-opiekun="kasia"]').disabled);
    console.log("PASS: dwie osoby o tej samej pełnej nazwie nie są rozstrzygane po kolejności listy");
    await karta.evaluate(() => {
      const opcja = document.createElement('option'); opcja.value = 'test-dawid'; opcja.textContent = 'Dawid Chyła'; document.getElementById('opiekun').append(opcja);
    });
    await karta.waitForFunction(() => !document.querySelector('[data-opiekun="dawid"]').disabled);
    liczbaPrzed = await karta.evaluate(() => wyszukiwania.length);
    await karta.evaluate(() => {
      document.querySelector('[data-opiekun="dawid"]').click();
      document.getElementById('opiekun').value = 'test-inny'; document.getElementById('opiekun').dispatchEvent(new Event('change', { bubbles: true }));
    });
    await karta.waitForTimeout(450);
    sprawdz.equal(await karta.evaluate(() => wyszukiwania.length), liczbaPrzed);
    sprawdz.equal(await karta.locator('#opiekun').inputValue(), 'test-inny');
    await karta.evaluate(() => { document.querySelector('[data-opiekun="dawid"]').click(); document.getElementById('czysc').click(); });
    await karta.waitForTimeout(450);
    sprawdz.equal(await karta.evaluate(() => wyszukiwania.length), liczbaPrzed);
    console.log("PASS: opóźnione załadowanie opcji, ręczna zmiana i Czyść anulują oczekujący skrót");
    await karta.evaluate(() => { autoSzukaj = true; });
    liczbaPrzed = await karta.evaluate(() => wyszukiwania.length);
    await przycisk("kasia").click();
    await karta.waitForFunction(() => document.getElementById('wyniki').textContent === 'test-kasia' && !jQuery.active);
    await karta.waitForTimeout(250);
    sprawdz.equal(await karta.evaluate(() => wyszukiwania.length), liczbaPrzed + 1);
    await karta.evaluate(() => { autoSzukaj = false; });
    console.log("PASS: istniejące automatyczne wyszukiwanie z change nie jest dublowane");
    await przycisk("kasia").focus();
    liczbaPrzed = await karta.evaluate(() => wyszukiwania.length);
    await przycisk("kasia").press("Enter");
    await karta.waitForFunction(liczba => wyszukiwania.length === liczba + 1 && !jQuery.active, liczbaPrzed);
    sprawdz.equal(await przycisk("kasia").getAttribute("type"), "button");
    await karta.locator('#opiekun option[value="test-iza"]').last().evaluate(opcja => opcja.remove());
    await karta.waitForFunction(() => [...document.querySelectorAll('.asystent-opiekunowie button')].every(przycisk => !przycisk.disabled));
    await karta.setViewportSize({ width: 320, height: 720 });
    const geometria = await karta.locator('.asystent-opiekunowie').evaluate(siatka => ({
      kolumny: getComputedStyle(siatka).gridTemplateColumns.split(' ').length,
      szerokoscFormularza: document.getElementById('filtry').getBoundingClientRect().width,
      szerokosci: [...siatka.children].map(element => element.getBoundingClientRect().width),
      przelewa: document.documentElement.scrollWidth > innerWidth,
      przedAkcjami: !!(siatka.compareDocumentPosition(document.getElementById('czysc')) & Node.DOCUMENT_POSITION_FOLLOWING),
      kolory: [...siatka.children].map(element => [getComputedStyle(element).backgroundColor, getComputedStyle(element).color])
    }));
    sprawdz.equal(geometria.kolumny, 2); sprawdz.equal(geometria.przelewa, false); sprawdz.equal(geometria.przedAkcjami, true);
    sprawdz.equal(geometria.szerokoscFormularza, 210);
    sprawdz.ok(geometria.szerokosci.every(szerokosc => szerokosc === geometria.szerokosci[0]));
    sprawdz.deepEqual(geometria.kolory, ['rgb(246, 178, 107)','rgb(255, 229, 153)','rgb(159, 197, 232)','rgb(252, 228, 214)'].map(kolor => [kolor, 'rgb(34, 34, 34)']));
    await karta.screenshot({ path: sciezka.join(__dirname, 'opiekunowie-320.png'), fullPage: true });
    console.log("PASS: klawiatura, kolory, dwie równe kolumny, pozycja przed akcjami i brak przewijania poziomego przy 320 px");
    await opcje.locator('#opiekunowie-wlaczone').uncheck(); await opcje.locator('#zapisz-opiekunow').click();
    await karta.locator('.asystent-opiekunowie').waitFor({ state: 'detached' });
    sprawdz.equal(await karta.locator('#opiekun').count(), 1);
    await opcje.locator('#opiekunowie-wlaczone').check(); await opcje.locator('#zapisz-opiekunow').click();
    await przycisk('kasia').waitFor();
    console.log("PASS: ustawienia MV3/ISOLATED → MAIN, wyłączenie i ponowne włączenie bez odświeżania");
    await karta.evaluate(() => { history.pushState({}, '', '?show=42'); document.body.append(document.createElement('div')); });
    await karta.locator('.asystent-opiekunowie').waitFor({ state: 'detached' });
    await karta.goto('https://crm-semper.pl/cmr/wavepanel/klient.php');
    sprawdz.equal(await karta.locator('.asystent-opiekunowie').count(), 0);
    await karta.goto('https://crm-semper.pl/cmr/wavepanel/szko.php');
    await przycisk('kasia').waitFor();
    await karta.evaluate(() => { natywne = true; });
    await przycisk('kasia').click();
    await karta.waitForURL(adres => adres.searchParams.get('opiekun') === 'test-kasia');
    sprawdz.equal(new URL(karta.url()).searchParams.get('status'), 'zamkniete');
    console.log("PASS: oryginalny submit z nawigacją zachowuje opiekuna i pozostałe parametry");
    await przycisk('kasia').waitFor();
    await karta.locator('label').filter({ hasText: 'Rodzaj szkolenia' }).evaluate(element => element.remove());
    await karta.locator('.asystent-opiekunowie').waitFor({ state: 'detached' });
    sprawdz.deepEqual(bledy, []);
    console.log("PASS: szczegóły szkolenia, inna podstrona i niepełny formularz nie dostają skrótów; brak wyjątków JS");
    const zapis = await robotnik.evaluate(() => chrome.storage.local.get('asystentOpiekunowieCRM'));
    sprawdz.equal(zapis.asystentOpiekunowieCRM.mapowanie.dawid, 'test-dawid');
  } finally {
    if (kontekst) await kontekst.close();
    // Usuwamy wyłącznie utworzony profil testu po sprawdzeniu pełnej ścieżki.
    const bezpieczny = sciezka.resolve(profil);
    if (sciezka.dirname(bezpieczny) === sciezka.resolve(__dirname) && sciezka.basename(bezpieczny).startsWith('.profil-opiekunowie-')) pliki.rmSync(bezpieczny, { recursive: true, force: true });
  }
})().catch(blad => { console.error(blad); process.exitCode = 1; });
