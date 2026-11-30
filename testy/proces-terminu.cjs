"use strict";
const sprawdz = require("node:assert/strict");
const pliki = require("node:fs");
const sciezka = require("node:path");
const system = require("node:os");
const { chromium: silnik } = require(process.env.ASYSTENT_PLAYWRIGHT || "playwright");
const katalog = sciezka.resolve(__dirname, "..");
const adres = "https://crm-semper.pl/cmr/wavepanel/";
const tabela = ["26–27.10.2026", "", "", "1/2", "Lubuski Urząd Wojewódzki", "Gorzów Wlkp.", "Sala A",
  "Potok 1400 semper", "Zarządzanie", "", "30", "", "", "Kontakt z tabelki", "1400"].join("\t");

function formularz(identyfikator) {
  return '<form id="forma" method="post" action="zapis-test.php">' +
    '<input type="hidden" name="params[opc]" value="add"><input type="hidden" name="params[iid]">' +
    '<input type="hidden" name="params[id]" value="' + identyfikator + '">' +
    '<div id="picker1"><input type="text" id="adm_czas" name="params[czas1]"></div>' +
    '<div id="picker2"><input type="text" id="adm_czas1" name="params[czas2]"></div>' +
    '<select name="params[os]"><option value="">Wybierz</option><option value="31">Gorzów Wielkopolski</option></select>' +
    '<label>Typ szkolenia <select id="typ"><option value="">Wybierz</option><option value="Z">Zamknięte</option></select></label>' +
    '<select id="klient"><option value="">Wybierz</option><option value="11">Lubuski Urząd Wojewódzki</option><option value="12">Lubuski Urząd Wojewódzki</option></select>' +
    '<select name="params[tren][]" multiple><option value="71">Jan Potok</option><option value="72">Anna Potok</option></select>' +
    '<label>Uwagi <textarea>Istniejąca uwaga.</textarea></label><input id="cena" value="50"><input id="kontakt" value="Dane CRM">' +
    '<input id="harmonogram" required><a href="#" id="todo_del" onclick="document.getElementById(\'forma\').submit();return false">Zapisz w lokalnym modelu</a></form>' +
    '<script src="jquery.test.js"></script><script src="jquery-ui.test.js"></script>' +
    '<script>jQuery("#adm_czas,#adm_czas1").datepicker({dateFormat:"dd.mm.yy"});</script>';
}

async function izolowany(kontekst, karta) {
  const sesja = await kontekst.newCDPSession(karta);
  const swiaty = [];
  sesja.on("Runtime.executionContextCreated", ({ context }) => {
    if (context.auxData?.type === "isolated") swiaty.push(context.id);
  });
  await sesja.send("Runtime.enable");
  for (const contextId of swiaty) {
    const wykonaj = async expression => {
      const odpowiedz = await sesja.send("Runtime.evaluate", { expression, contextId, returnByValue: true, awaitPromise: true });
      if (odpowiedz.exceptionDetails) throw new Error(odpowiedz.result.description);
      return odpowiedz.result.value;
    };
    if (await wykonaj("!!globalThis.AsystentCRM?.importTerminu")) return wykonaj;
  }
  throw new Error("Rozszerzenie nie uruchomiło izolowanego adaptera importu.");
}

const klienci = [
  { identyfikator: "11", nazwa: "Lubuski Urząd Wojewódzki", nip: "111-111-11-11", miejscowosc: "Zielona Góra" },
  { identyfikator: "12", nazwa: "Lubuski Urząd Wojewódzki", nip: "222-222-22-22", miejscowosc: "Gorzów Wielkopolski" }
];

(async () => {
  const profil = pliki.mkdtempSync(sciezka.join(system.tmpdir(), "asystent-termin-"));
  let kontekst;
  const bledy = [];
  let liczbaZapisow = 0;
  try {
    kontekst = await silnik.launchPersistentContext(profil, {
      executablePath: process.env.ASYSTENT_CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe",
      headless: true, ignoreDefaultArgs: ["--disable-extensions"],
      args: ["--enable-unsafe-extension-debugging", "--disable-background-networking", "--disable-component-update", "--host-resolver-rules=MAP * ~NOTFOUND"]
    });
    const sesja = await kontekst.browser().newBrowserCDPSession();
    const rozszerzenie = await sesja.send("Extensions.loadUnpacked", { path: katalog });
    const robotnik = kontekst.serviceWorkers()[0] || await kontekst.waitForEvent("serviceworker");
    await robotnik.evaluate(async () => {
      while (!(await chrome.storage.local.get("asystentUstawienia")).asystentUstawienia) await new Promise(rozwiaz => setTimeout(rozwiaz, 20));
      await chrome.storage.local.set({ asystentUstawienia: { trybPanelu: "plywajacy", zwiniety: false } });
    });
    await kontekst.route("**/*", trasa => {
      const url = trasa.request().url();
      if (!url.startsWith(adres)) return trasa.abort();
      const sciezkaCrm = new URL(url).pathname.split("/").at(-1);
      if (["jquery.test.js", "jquery-ui.test.js"].includes(sciezkaCrm)) {
        const plik = sciezkaCrm.replace(".test", "");
        return trasa.fulfill({ contentType: "text/javascript", body: pliki.readFileSync(sciezka.join(katalog, "testy", "biblioteki", plik)) });
      }
      let zawartosc = "<h1>Lokalny model CRM</h1>";
      if (sciezkaCrm === "szko.php") zawartosc += '<a href="szko_term_adm.php?test=42" id="termin">Dodaj termin w modelu</a>' +
        '<a href="nowe-szkolenie-test.php">Dodaj nowe szkolenie</a>';
      if (sciezkaCrm === "szko_term_adm.php") zawartosc += formularz(new URL(url).searchParams.get("test") === "43" ? "43" : "42");
      if (sciezkaCrm === "zapis-test.php" && trasa.request().method() === "POST") {
        liczbaZapisow++;
        zawartosc += '<script>location.replace("wynik-test.php");</script>';
      }
      return trasa.fulfill({ contentType: "text/html", body: '<!doctype html><meta charset="utf-8">' + zawartosc });
    });
    const karta = await kontekst.newPage();
    karta.on("pageerror", blad => { bledy.push(blad.message); console.error(blad.message); });
    const druga = await kontekst.newPage();
    druga.on("pageerror", blad => { bledy.push(blad.message); console.error(blad.message); });
    const sekcja = strona => strona.locator("#asystent-crm-panel #szkolenia-z-tabelki");
    async function wklej(strona, zrodlo) {
      await sekcja(strona).locator(":scope > summary").click();
      await sekcja(strona).locator("#szkolenia-zrodlo").fill(zrodlo);
      await sekcja(strona).getByRole("button", { name: "Analizuj", exact: true }).click();
      await sekcja(strona).getByText(/Wiersz 1 · Gotowy/).click();
    }
    await karta.goto(adres + "index.php");
    await wklej(karta, tabela);
    await sekcja(karta).getByRole("button", { name: "Rozpocznij dodawanie terminu" }).click();
    await karta.waitForURL(adres + "szko.php");
    await sekcja(karta).getByText(/Rozpoczęty import/).waitFor();
    sprawdz.equal(await sekcja(karta).locator("#szkolenia-zrodlo").inputValue(), tabela);
    const alarmy = await robotnik.evaluate(() => chrome.alarms.getAll());
    sprawdz.ok(alarmy.some(alarm => alarm.name.startsWith("asystentImportTerminu:") && alarm.scheduledTime > Date.now()));
    await druga.goto(adres + "szko.php");
    await sekcja(druga).locator(":scope > summary").click();
    sprawdz.equal(await sekcja(druga).locator("#szkolenia-zrodlo").inputValue(), "");
    await druga.locator("#asystent-crm-panel #szkolenia-z-tabelki > summary").click();
    await wklej(druga, tabela.replace("Zarządzanie", "Brakujący tytuł"));
    await sekcja(druga).getByRole("button", { name: "Rozpocznij dodawanie terminu" }).dblclick();
    await sekcja(druga).getByText(/Rozpoczęty import/).waitFor();
    await (await izolowany(kontekst, druga))("AsystentCRM.zrodloDopasowan = { tytuly: async () => [] }; true");
    await sekcja(druga).getByText("Dopasowania w CRM (tytuł, klient, trener)").click();
    await sekcja(druga).getByRole("button", { name: "Szukaj w CRM" }).click();
    const nowy = sekcja(druga).getByRole("button", { name: "Otwórz formularz nowego szkolenia" });
    await nowy.waitFor();
    sprawdz.equal(liczbaZapisow, 0);
    await nowy.click();
    await druga.waitForURL(adres + "nowe-szkolenie-test.php");
    await druga.goto(adres + "szko.php");
    await (await izolowany(kontekst, druga))("AsystentCRM.zrodloDopasowan = { tytuly: async () => [] }; true");
    await sekcja(druga).getByText("Dopasowania w CRM (tytuł, klient, trener)").click();
    await sekcja(druga).getByRole("button", { name: "Szukaj w CRM" }).click();
    await nowy.click();
    await sekcja(druga).getByText(/Sprawdź poprzednią próbę/).waitFor();
    await sekcja(druga).getByRole("button", { name: "Anuluj i usuń dane importu" }).click();
    await druga.reload();
    await sekcja(druga).locator(":scope > summary").click();
    sprawdz.equal(await sekcja(druga).locator("#szkolenia-zrodlo").inputValue(), "");
    await druga.close();

    const zrodlo = await izolowany(kontekst, karta);
    await zrodlo('AsystentCRM.zrodloDopasowan = { tytuly: () => new Promise(() => {}) }; true');
    await sekcja(karta).getByText("Dopasowania w CRM (tytuł, klient, trener)").click();
    const szukaj = sekcja(karta).getByRole("button", { name: "Szukaj w CRM" });
    await szukaj.click();
    await sekcja(karta).getByText(/^Tytuł szkolenia:.*CRM nie odpowiedział/).waitFor({ timeout: 11000 });
    await zrodlo('AsystentCRM.zrodloDopasowan = {' +
      'tytuly: async () => [{ identyfikator:"42", nazwa:"Zarządzanie" }],' +
      'klienci: async () => ' + JSON.stringify(klienci) + ', odnosnikTerminu: () => document.querySelector("#termin") }; true');
    await szukaj.click();
    const tytul = sekcja(karta).getByRole("combobox", { name: "Tytuł szkolenia" });
    const klient = sekcja(karta).getByRole("combobox", { name: "Klient", exact: true });
    sprawdz.equal(await tytul.inputValue(), "");
    sprawdz.equal(await klient.inputValue(), "");
    sprawdz.match(await klient.textContent(), /1111111111.*2222222222/);
    await tytul.selectOption("42");
    await klient.selectOption("12");
    await sekcja(karta).getByRole("button", { name: "Otwórz nowy termin wybranego szkolenia" }).click();
    await karta.waitForURL(adres + "szko_term_adm.php?test=42");
    const otworzPodglad = () => sekcja(karta).getByText("Uzupełnij nowy termin w CRM").click();
    const przygotuj = () => sekcja(karta).getByRole("button", { name: "Potwierdzam szkolenie — sprawdź formularz" }).click();
    await karta.goto(adres + "szko_term_adm.php?test=43");
    await otworzPodglad();
    await przygotuj();
    await sekcja(karta).getByText(/formularz dotyczy innego szkolenia/).waitFor();
    sprawdz.equal(await karta.locator("#adm_czas").inputValue(), "");
    await karta.goto(adres + "szko_term_adm.php?test=42");
    await sekcja(karta).getByText(/Rozpoczęty import/).waitFor();
    const adapterFormularza = await izolowany(kontekst, karta);
    await adapterFormularza('AsystentCRM.zrodloDopasowan = { poleKlienta: () => document.querySelector("#klient"), terminy: async dane => [' +
      '{ ...dane, identyfikator: "90", grupa: "Grupa 2 z 2" }, { ...dane, identyfikator: "91" }] }; true');
    await sekcja(karta).getByText("Dopasowania w CRM (tytuł, klient, trener)").click();
    await szukaj.click();
    const trener = sekcja(karta).getByRole("combobox", { name: "Trener", exact: true });
    sprawdz.equal(await trener.inputValue(), "");
    sprawdz.match(await trener.textContent(), /Jan Potok.*Anna Potok/);
    await trener.selectOption("72");
    await otworzPodglad();
    const dataDo = sekcja(karta).getByLabel("Termin do (RRRR-MM-DD)", { exact: true });
    await dataDo.fill("2026-02-31");
    await przygotuj();
    await sekcja(karta).getByText(/nieprawidłow|nie istnieje|prawidłow.*dat/i).last().waitFor();
    await dataDo.fill("2026-10-27");
    await przygotuj();
    await sekcja(karta).getByRole("button", { name: "Uzupełnij wskazane pola" }).click();
    for (const [selektor, wartosc] of Object.entries({
      "#adm_czas": "26.10.2026", "#adm_czas1": "27.10.2026", "#klient": "12", "#typ": "Z", "#cena": "50", "#kontakt": "Dane CRM",
      'select[name="params[tren][]"]': "72", 'select[name="params[os]"]': "31", "#harmonogram": ""
    })) sprawdz.equal(await karta.locator(selektor).inputValue(), wartosc, selektor);
    const uwagi = await karta.locator("form textarea").inputValue();
    sprawdz.match(uwagi, /^Istniejąca uwaga\.\s+!! UWAGA !! - dodane z tabelki/);
    sprawdz.match(uwagi, /Grupa 1 z 2\nPlanowana liczba uczestników: 30/);
    sprawdz.doesNotMatch(uwagi, /1400|Sala A|Kontakt z tabelki/);
    await karta.evaluate(() => {
      const lista = document.querySelector("#klient");
      const pole = document.createElement("input");
      pole.id = "klient";
      pole.type = "hidden";
      pole.name = "klient-test";
      const wyszukaj = document.createElement("input");
      wyszukaj.id = "klient-autocomplete";
      lista.replaceWith(pole, wyszukaj);
      jQuery(wyszukaj).autocomplete({ source: [], select: (zdarzenie, pozycja) => {
        pole.value = pozycja.item.identyfikator;
        wyszukaj.value = pozycja.item.label;
        return false;
      } });
      wyszukaj.addEventListener("wybierz-klienta-test", zdarzenie => jQuery(wyszukaj).autocomplete("option", "select")(zdarzenie, {
        item: { label: "Lubuski Urząd Wojewódzki", identyfikator: zdarzenie.detail }
      }));
    });
    await adapterFormularza('AsystentCRM.zrodloDopasowan.ustawKlienta = (termin, identyfikator) => termin.formularz.querySelector("#klient-autocomplete")' +
      '.dispatchEvent(new CustomEvent("wybierz-klienta-test", { detail: identyfikator })); true');
    await przygotuj();
    await sekcja(karta).getByRole("button", { name: "Uzupełnij wskazane pola" }).click();
    sprawdz.equal(await karta.locator("#klient").inputValue(), "12");
    sprawdz.equal(await karta.locator("#klient-autocomplete").inputValue(), "Lubuski Urząd Wojewódzki");
    sprawdz.equal(await karta.locator("form textarea").inputValue(), uwagi);
    const zweryfikuj = sekcja(karta).getByRole("button", { name: "Zweryfikuj formularz do zapisu" });
    await zweryfikuj.click();
    await sekcja(karta).getByText(/Zweryfikuj powiązania/).waitFor();
    const zapiszNatywnie = karta.getByRole("link", { name: "Zapisz w lokalnym modelu" });
    await zapiszNatywnie.click();
    await sekcja(karta).getByText(/Przed zapisem sprawdź pola/).waitFor();
    sprawdz.equal(liczbaZapisow, 0);
    await karta.locator("#harmonogram").fill("Potwierdzony harmonogram CRM");
    await zweryfikuj.click();
    await sekcja(karta).getByText(/Termin ID 91/).waitFor();
    sprawdz.equal(await sekcja(karta).getByText(/Termin ID 90/).count(), 0);
    sprawdz.equal(liczbaZapisow, 0);
    await sekcja(karta).getByRole("checkbox", { name: /Sprawdziłem wskazane terminy/ }).check();
    await zweryfikuj.click();
    await sekcja(karta).getByText(/Formularz zweryfikowany/).waitFor();

    const skalaPlywajacego = karta.locator("#asystent-crm-panel #skala-wartosc");
    const ustawSkalePlywajacego = async skala => {
      const panel = karta.locator("#asystent-crm-panel");
      await panel.locator("#skala-domyslna").evaluate(przycisk => przycisk.click());
      const kierunek = skala < 100 ? "#skala-zmniejsz" : "#skala-zwieksz";
      for (let krok = 0; krok < Math.abs(skala - 100) / 10; krok++) await panel.locator(kierunek).evaluate(przycisk => przycisk.click());
      sprawdz.equal(await skalaPlywajacego.textContent(), skala + "%");
    };
    for (const szerokosc of [320, 360, 390, 768]) {
      await karta.setViewportSize({ width: szerokosc, height: 1000 });
      for (const skala of [70, 80, 90, 100, 110, 120]) {
        await ustawSkalePlywajacego(skala);
        const obszar = await sekcja(karta).boundingBox();
        sprawdz.ok(obszar && obszar.x >= 0 && obszar.x + obszar.width <= szerokosc + 1,
          "Szerokość przewijanego panelu: " + szerokosc + " przy " + skala + "%");
        sprawdz.equal(await sekcja(karta).evaluate(wezel => wezel.open), true);
      }
    }
    await ustawSkalePlywajacego(90);
    await karta.setViewportSize({ width: 1280, height: 1000 });
    await zapiszNatywnie.dblclick({ noWaitAfter: true });
    await karta.waitForURL(adres + "wynik-test.php");
    sprawdz.equal(liczbaZapisow, 1);
    await sekcja(karta).locator(":scope > summary").click();
    await sekcja(karta).getByText(/Wynik zapisu niepotwierdzony/).waitFor();
    await karta.reload();
    await sekcja(karta).locator(":scope > summary").click();
    sprawdz.equal(liczbaZapisow, 1);
    const adapterWyniku = await izolowany(kontekst, karta);
    await adapterWyniku('AsystentCRM.zrodloDopasowan = { wynikZapisu: async dane => ({ ...dane, status: "zapisano", identyfikator: "92", identyfikatorSzkolenia: "43" }) }; true');
    const sprawdzZapis = sekcja(karta).getByRole("button", { name: "Sprawdź wynik zapisu" });
    const odczytajWersje = () => robotnik.evaluate(async () => Math.max(...Object.values(await chrome.storage.session.get(null)).map(operacja => operacja.wersja)));
    const wersjaPrzed = await odczytajWersje();
    await sprawdzZapis.click();
    for (let proba = 0; proba < 40 && await odczytajWersje() === wersjaPrzed; proba++) await karta.waitForTimeout(50);
    sprawdz.ok(await odczytajWersje() > wersjaPrzed);
    await sekcja(karta).getByText(/Wynik zapisu niepotwierdzony/).waitFor();
    await adapterWyniku('AsystentCRM.zrodloDopasowan.wynikZapisu = async dane => ({ ...dane, status: "zapisano", identyfikator: "92" }); true');
    await sprawdzZapis.click();
    await sekcja(karta).getByText(/Zapisano i potwierdzono · ID 92/).waitFor();
    await karta.bringToFront();
    const panelPlywajacy = karta.locator("#asystent-crm-panel");
    await panelPlywajacy.locator("#narzedzia-diagnostyczne > summary").click();
    await panelPlywajacy.locator("summary").filter({ hasText: "Historia i ustawienia" }).click();
    await panelPlywajacy.locator("#otworz-boczny").click();
    let cel;
    for (let proba = 0; proba < 50 && !cel; proba++) {
      cel = (await sesja.send("Target.getTargets")).targetInfos.find(wpis => wpis.url === "chrome-extension://" + rozszerzenie.id + "/sidepanel.html");
      if (!cel) await karta.waitForTimeout(100);
    }
    sprawdz.ok(cel, "Chrome utworzył panel boczny");
    const { sessionId: identyfikatorSesji } = await sesja.send("Target.attachToTarget", { targetId: cel.targetId, flatten: false });
    let numer = 0;
    const oczekujace = new Map();
    sesja.on("Target.receivedMessageFromTarget", zdarzenie => {
      if (zdarzenie.sessionId !== identyfikatorSesji) return;
      const odpowiedz = JSON.parse(zdarzenie.message);
      const zadanie = oczekujace.get(odpowiedz.id);
      if (!zadanie) return;
      oczekujace.delete(odpowiedz.id);
      if (odpowiedz.error) zadanie.odrzuc(new Error(odpowiedz.error.message));
      else zadanie.rozwiaz(odpowiedz.result);
    });
    const wywolaj = (metoda, parametry) => new Promise((rozwiaz, odrzuc) => {
      const id = ++numer;
      oczekujace.set(id, { rozwiaz, odrzuc });
      sesja.send("Target.sendMessageToTarget", { sessionId: identyfikatorSesji, message: JSON.stringify({ id, method: metoda, params: parametry }) }).catch(odrzuc);
    });
    async function odczytajBoczny(wyrazenie) {
      const odpowiedz = await wywolaj("Runtime.evaluate", { expression: wyrazenie, returnByValue: true, awaitPromise: true });
      if (odpowiedz.exceptionDetails) throw new Error(odpowiedz.result.description);
      return odpowiedz.result.value;
    }
    const sekcjaBoczna = 'document.getElementById("widok")?.shadowRoot?.getElementById("szkolenia-z-tabelki")';
    for (let proba = 0; proba < 50 && !await odczytajBoczny(`!!${sekcjaBoczna}`); proba++) await karta.waitForTimeout(100);
    sprawdz.match(await odczytajBoczny(`${sekcjaBoczna}.textContent`), /Zapisano i potwierdzono/);
    for (const szerokosc of [320, 360, 390, 768]) {
      await wywolaj("Emulation.setDeviceMetricsOverride", { width: szerokosc, height: 800, deviceScaleFactor: 1, mobile: false });
      await odczytajBoczny('document.getElementById("skala-domyslna").click()');
      for (let krok = 0; krok < 3; krok++) await odczytajBoczny('document.getElementById("skala-zmniejsz").click()');
      for (const skala of [70, 80, 90, 100, 110, 120]) {
        sprawdz.equal(await odczytajBoczny('document.getElementById("skala-wartosc").textContent'), skala + "%");
        sprawdz.equal(await odczytajBoczny(`document.documentElement.scrollWidth <= innerWidth && ${sekcjaBoczna}.getBoundingClientRect().right <= innerWidth`), true);
        if (skala !== 120) await odczytajBoczny('document.getElementById("skala-zwieksz").click()');
      }
    }
    await wywolaj("Emulation.setDeviceMetricsOverride", { width: 390, height: 800, deviceScaleFactor: 1, mobile: false });
    async function kliknijNaglowekBoczny() {
      const { x, y } = await odczytajBoczny(`(() => {
        const naglowek = ${sekcjaBoczna}.querySelector(":scope > summary");
        naglowek.scrollIntoView({ block: "center", behavior: "instant" });
        const obszar = naglowek.getBoundingClientRect();
        return { x: obszar.x + 20, y: obszar.y + obszar.height / 2 };
      })()`);
      await wywolaj("Input.dispatchMouseEvent", { type: "mousePressed", x, y, button: "left", clickCount: 1 });
      await wywolaj("Input.dispatchMouseEvent", { type: "mouseReleased", x, y, button: "left", clickCount: 1 });
    }
    const przedKliknieciem = await odczytajBoczny(`${sekcjaBoczna}.open`);
    for (const otwarty of [!przedKliknieciem, przedKliknieciem]) {
      await kliknijNaglowekBoczny();
      await karta.waitForFunction(otwarty => document.querySelector("#asystent-crm-panel").shadowRoot.getElementById("szkolenia-z-tabelki").open === otwarty, otwarty);
      sprawdz.equal(await odczytajBoczny(`${sekcjaBoczna}.open`), otwarty);
    }
    await odczytajBoczny(`[...${sekcjaBoczna}.querySelectorAll("button")].find(element => element.textContent === "Anuluj i usuń dane importu").click()`);
    const odczytajSesje = () => robotnik.evaluate(async () => Object.keys(await chrome.storage.session.get(null)));
    for (let proba = 0; proba < 40 && (await odczytajSesje()).length; proba++) await karta.waitForTimeout(100);
    sprawdz.deepEqual(await odczytajSesje(), []);
    sprawdz.equal(await robotnik.evaluate(async () => (await chrome.alarms.getAll()).filter(alarm => alarm.name.startsWith("asystentImportTerminu:")).length), 0);
    await odczytajBoczny('document.getElementById("powrot").click()');
    await panelPlywajacy.waitFor({ state: "visible" });
    sprawdz.equal(await sekcja(karta).evaluate(wezel => wezel.open), przedKliknieciem);
    sprawdz.deepEqual(bledy, []);
    console.log("OK: MV3, dwa konteksty kart, wznowienie, brak tytułu, timeout, NIP, trener, daty, pola, duplikaty, zapis i wynik, oba panele 320/360/390/768 px.");
  } finally {
    await kontekst?.close();
    if (sciezka.dirname(sciezka.resolve(profil)) === sciezka.resolve(system.tmpdir()) && sciezka.basename(profil).startsWith("asystent-termin-")) {
      pliki.rmSync(profil, { recursive: true, force: true });
    }
  }
})().catch(blad => { console.error(blad); process.exitCode = 1; });
