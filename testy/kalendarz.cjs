"use strict";
const sprawdz = require("node:assert/strict");
const sciezka = require("node:path");
const pliki = require("node:fs");
const { chromium: silnik } = require(process.env.ASYSTENT_PLAYWRIGHT || "playwright");
const katalog = sciezka.resolve(__dirname, "..");

(async () => {
  const przegladarka = await silnik.launch({ executablePath: process.env.ASYSTENT_CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe",
    headless: true, args: ["--disable-background-networking", "--disable-component-update", "--host-resolver-rules=MAP * ~NOTFOUND"] });
  try {
    const strona = await przegladarka.newPage({ viewport: { width: 1000, height: 720 } });
    const bledy = [];
    strona.on("pageerror", blad => bledy.push(blad.message));
    await strona.route("**/*", trasa => {
      const adres = new URL(trasa.request().url());
      const plik = sciezka.resolve(katalog, adres.pathname === "/cmr/wavepanel/szko.php" ? "testy/kalendarz.html" : "." + decodeURIComponent(adres.pathname));
      if (plik.startsWith(katalog + sciezka.sep) && pliki.existsSync(plik)) {
        const zawartosc = pliki.readFileSync(plik);
        trasa.fulfill({ body: adres.pathname === "/cmr/wavepanel/szko.php" ? zawartosc.toString().replace('<meta charset="utf-8">', '<meta charset="utf-8"><base href="http://lokalny.test/testy/">') : zawartosc, contentType: plik.endsWith(".js") ? "text/javascript" : plik.endsWith(".css") ? "text/css" : "text/html" });
      } else trasa.abort();
    });
    // Adapter CRM uruchamia się wyłącznie w zakresie stron zadeklarowanym w manifeście.
    await strona.goto("http://lokalny.test/cmr/wavepanel/szko.php");
    const oknoKalendarza = strona.locator("#ui-datepicker-div");
    const poleOd = strona.locator("#lokalny-od");
    const poleDo = strona.locator("#lokalny-do");
    const miesiace = () => oknoKalendarza.locator(".ui-datepicker-month").allTextContents();
    const zamknij = () => poleDo.press("Escape");
    const dzien = (miesiac, numer) => oknoKalendarza.locator(`td[data-month="${miesiac}"] a`).filter({ hasText: new RegExp(`^${numer}$`) });
    const kolor = odnosnik => odnosnik.evaluate(wezel => ({ tlo: getComputedStyle(wezel).backgroundColor, tekst: getComputedStyle(wezel).color }));
    const wybierzOd = async wartosc => { await poleOd.fill(wartosc); await poleOd.press("Tab"); };
    const sprawdzPozycje = async pole => {
      await strona.evaluate(() => new Promise(zakoncz => requestAnimationFrame(() => requestAnimationFrame(zakoncz))));
      const obszar = await oknoKalendarza.boundingBox();
      const wejscie = await pole.boundingBox();
      const ekran = strona.viewportSize();
      sprawdz.ok(obszar.x >= 7 && obszar.x + obszar.width <= ekran.width - 7, JSON.stringify({ obszar, ekran, styl: await oknoKalendarza.getAttribute("style"), uklad: await oknoKalendarza.getAttribute("data-asystent-uklad") }));
      sprawdz.ok(obszar.y >= 0 && obszar.y + obszar.height <= ekran.height);
      sprawdz.ok(obszar.y >= wejscie.y + wejscie.height || obszar.y + obszar.height <= wejscie.y,
        JSON.stringify({ obszar, wejscie, styl: await oknoKalendarza.getAttribute("style") }));
    };
    sprawdz.equal(await oknoKalendarza.isVisible(), false);
    await strona.reload();
    sprawdz.equal(await oknoKalendarza.isVisible(), false);
    // Rzeczywista reguła CRM powiększa komórki i powodowała nachodzenie tabel miesięcy.
    await strona.addStyleTag({ content: ".ui-datepicker td { padding:5px 10px; height:16px; line-height:16px; text-align:left; background:#fff; border:1px solid #e5e5e5 !important; }" });
    console.log("OK: reload, autofocus, focus(), trigger('focus') i show() nie otwierają popupu");
    await wybierzOd("2027-01-31");
    await poleDo.click();
    sprawdz.equal(await oknoKalendarza.isVisible(), true);
    sprawdz.deepEqual(await miesiace(), ["Styczeń", "Luty"]);
    sprawdz.equal(await poleDo.inputValue(), "");
    sprawdz.equal(await oknoKalendarza.locator(".ui-datepicker-group").count(), 2);
    const obszaryMiesiecy = await oknoKalendarza.locator(".ui-datepicker-group").evaluateAll(grupy => grupy.map(grupa => ({
      grupa: grupa.getBoundingClientRect().toJSON(), tabela: grupa.querySelector("table").getBoundingClientRect().toJSON()
    })));
    sprawdz.ok(obszaryMiesiecy[0].tabela.right <= obszaryMiesiecy[1].tabela.left);
    obszaryMiesiecy.forEach(({ grupa, tabela }) => sprawdz.ok(tabela.left >= grupa.left && tabela.right <= grupa.right));
    await sprawdzPozycje(poleDo);
    await oknoKalendarza.locator(".ui-datepicker-next").click();
    sprawdz.deepEqual(await miesiace(), ["Luty", "Marzec"]);
    await sprawdzPozycje(poleDo);
    await oknoKalendarza.locator(".ui-datepicker-prev").click();
    await dzien(0, 30).click();
    sprawdz.equal(await poleDo.inputValue(), "2027-01-30");
    sprawdz.equal(await oknoKalendarza.isVisible(), false);
    await poleDo.click();
    sprawdz.deepEqual(await kolor(dzien(0, 30)), { tlo: "rgb(230, 244, 223)", tekst: "rgb(32, 53, 28)" });
    await dzien(0, 31).click();
    sprawdz.equal(await poleDo.inputValue(), "2027-01-31");
    console.log("OK: dwa miesiące, pusty Termin do, sobota/niedziela klikalne, jasnozielony wybór i ciemny tekst");
    await poleDo.fill(""); await wybierzOd("2026-12-31"); await poleDo.click();
    sprawdz.deepEqual(await miesiace(), ["Grudzień", "Styczeń"]);
    sprawdz.deepEqual(await oknoKalendarza.locator(".ui-datepicker-year").allTextContents(), ["2026", "2027"]);
    await zamknij();
    await wybierzOd("2020-01-31"); await poleDo.click();
    sprawdz.equal((await kolor(dzien(0, 4))).tlo, "rgb(191, 191, 191)");
    sprawdz.equal((await kolor(dzien(0, 6))).tlo, "rgb(217, 217, 217)");
    for (const numer of [4, 6]) {
      const komorka = await dzien(0, numer).evaluate(odnosnik => ({
        tlo: getComputedStyle(odnosnik.parentElement).backgroundColor,
        padding: getComputedStyle(odnosnik.parentElement).padding,
        zaokraglenie: getComputedStyle(odnosnik).borderRadius
      }));
      sprawdz.equal(komorka.tlo, (await kolor(dzien(0, numer))).tlo);
      sprawdz.equal(komorka.padding, "0px");
      sprawdz.equal(komorka.zaokraglenie, "0px");
    }
    sprawdz.equal(await oknoKalendarza.locator("th.ui-datepicker-week-end").first().evaluate(wezel => getComputedStyle(wezel).color), "rgb(107, 115, 108)");
    await dzien(0, 4).click();
    sprawdz.equal(await poleDo.inputValue(), "2020-01-04");
    await poleDo.click();
    sprawdz.equal((await kolor(dzien(0, 4))).tlo, "rgb(230, 244, 223)");
    console.log("OK: zmiana roku, przygaszone nagłówki/weekendy/przeszłość, przeszły weekend wybieralny; wybór ma priorytet");
    await zamknij(); await poleDo.fill(""); await poleOd.fill(""); await poleDo.click();
    const dzisiaj = oknoKalendarza.locator(".ui-datepicker-today a");
    sprawdz.equal((await kolor(dzisiaj)).tlo, "rgb(255, 255, 255)");
    await dzisiaj.click(); await poleDo.click();
    sprawdz.equal((await kolor(dzisiaj)).tlo, "rgb(230, 244, 223)");
    await zamknij();
    // Idempotencja i zachowanie callbacku/formatu CRM.
    await strona.evaluate(() => {
      AsystentKalendarzCRM.podlaczIstniejace(); AsystentKalendarzCRM.podlaczIstniejace();
      window.liczbaWyborow = 0;
      jQuery("#lokalny-do").datepicker("option", "onSelect", () => window.liczbaWyborow++);
    });
    await poleDo.click(); await oknoKalendarza.locator(".ui-state-active").click();
    sprawdz.equal(await strona.evaluate(() => window.liczbaWyborow), 1);
    sprawdz.match(await poleDo.inputValue(), /^\d{4}-\d{2}-\d{2}$/);
    sprawdz.equal(await strona.locator("#formularz .ui-datepicker-trigger").count(), 2);
    console.log("OK: dzisiaj różni się od wyboru, brak duplikatów, callback i format yy-mm-dd zachowane");
    await strona.evaluate(() => jQuery("#lokalny-od, #lokalny-do").datepicker("option", "dateFormat", "dd.mm.yy"));
    await poleDo.fill(""); await wybierzOd("31.12.2026"); await poleDo.click();
    sprawdz.deepEqual(await miesiace(), ["Grudzień", "Styczeń"]);
    await dzien(0, 5).click();
    sprawdz.equal(await poleDo.inputValue(), "05.01.2027");
    console.log("OK: adapter zachowuje również format dd.mm.yy zmieniony przez CRM");
    await strona.locator("#formularz").evaluate(wezel => { wezel.style.cssText = "position:absolute;top:400px;left:600px"; });
    await strona.evaluate(() => scrollTo(0, 100));
    await poleDo.click(); await sprawdzPozycje(poleDo);
    await strona.evaluate(() => scrollTo(0, 250)); await sprawdzPozycje(poleDo);
    await zamknij();
    await strona.evaluate(() => {
      jQuery("#lokalny-do").trigger("click");
      jQuery("#lokalny-do").trigger("focus");
      jQuery("#lokalny-do").datepicker("show");
    });
    sprawdz.equal(await oknoKalendarza.isVisible(), false);
    await strona.locator("#formularz .ui-datepicker-trigger").last().click();
    sprawdz.equal(await oknoKalendarza.isVisible(), true);
    await zamknij();
    await poleDo.press("ArrowDown");
    sprawdz.equal(await oknoKalendarza.isVisible(), true);
    await zamknij();
    console.log("OK: przewijanie zwykłego pola, natywny przycisk, klawiatura, odrzucenie syntetycznych zdarzeń");
    for (const polozenie of ["top:30px;right:10px", "bottom:20px;right:10px"]) {
      await strona.locator("#formularz").evaluate((wezel, styl) => { wezel.style.cssText = "position:fixed;" + styl; }, polozenie);
      await poleDo.click(); await sprawdzPozycje(poleDo);
      await strona.evaluate(() => scrollTo(0, 300)); await sprawdzPozycje(poleDo);
      await zamknij();
    }
    await strona.setViewportSize({ width: 360, height: 300 });
    await poleDo.click(); await sprawdzPozycje(poleDo);
    await strona.setViewportSize({ width: 1000, height: 720 });
    await sprawdzPozycje(poleDo);
    await zamknij();
    await strona.locator("#formularz").evaluate(wezel => { wezel.style.cssText = ""; });
    await strona.evaluate(() => scrollTo(0, 0));
    await wybierzOd("31.01.2027"); await poleDo.fill("30.01.2027"); await poleDo.click();
    await strona.screenshot({ path: sciezka.join(__dirname, "kalendarz-podglad.png") });
    await zamknij();
    const zachowane = await strona.evaluate(() => {
      const pole = document.createElement("input");
      const alternatywne = document.createElement("input");
      alternatywne.id = "lokalny-alternatywny";
      document.body.append(pole, alternatywne);
      jQuery(pole).datepicker({ dateFormat: "dd.mm.yy", minDate: 0, altField: "#lokalny-alternatywny" });
      pole.value = "04.01.2020";
      alternatywne.value = "zachowaj";
      AsystentKalendarz.podlaczKalendarz(jQuery, pole);
      return [pole.value, alternatywne.value];
    });
    sprawdz.deepEqual(zachowane, ["04.01.2020", "zachowaj"]);
    // CRM klonuje dane jQuery, usuwa instancję datepickera i inicjalizuje ją ponownie.
    await strona.evaluate(() => {
      const wzorzec = jQuery("#lokalny-do").parent();
      for (const numer of [2, 3, 4]) {
        const wiersz = wzorzec.clone(true, true).appendTo("#formularz");
        wiersz.find(".ui-datepicker-trigger").remove();
        wiersz.find("input").attr("id", "klon-" + numer).removeClass("hasDatepicker")
          .removeData("datepicker").val("").datepicker({ dateFormat: "yy-mm-dd" });
      }
    });
    for (const numer of [2, 3, 4]) {
      const pole = strona.locator("#klon-" + numer);
      await pole.click();
      sprawdz.equal(await oknoKalendarza.locator(".ui-datepicker-group").count(), 2);
      await pole.press("Escape");
      await pole.locator("..").locator(".ui-datepicker-trigger").click();
      sprawdz.equal(await oknoKalendarza.isVisible(), true);
      await pole.press("Escape");
    }
    await strona.evaluate(() => {
      jQuery("#klon-2").datepicker("destroy").datepicker({ dateFormat: "yy-mm-dd" });
    });
    await strona.locator("#klon-2").click();
    sprawdz.equal(await oknoKalendarza.locator(".ui-datepicker-group").count(), 2);
    await strona.locator("#klon-2").press("Escape");
    await strona.locator("#klon-2").locator("..").locator(".ui-datepicker-trigger").click();
    sprawdz.equal(await oknoKalendarza.isVisible(), true);
    await strona.locator("#klon-2").press("Escape");
    console.log("OK: kolejne klony z danymi jQuery i ponowna inicjalizacja tego samego pola zawsze pokazują dwa miesiące; ikony działają");
    // Odtworzenie potwierdzonego DOM i leniwej inicjalizacji z term.js CRM.
    const formularzCRM = pliki.readFileSync(sciezka.join(__dirname, "kalendarz.html"), "utf8").split("<script>")[0]
      .replace('<meta charset="utf-8">', '<meta charset="utf-8"><base href="http://lokalny.test/testy/">')
      .replace('id="formularz"', 'id="forma"')
      .replace('<label>Termin od <input id="lokalny-od" autocomplete="off" autofocus>', '<label id="picker1">Termin od <input id="adm_czas" name="params[czas1]" type="text" autocomplete="off">')
      .replace('<label>Termin do <input id="lokalny-do" autocomplete="off">', '<label id="picker2">Termin od <input id="adm_czas1" name="params[czas2]" type="text" autocomplete="off">') + `<script>
        document.dispatchEvent(new CustomEvent("asystent-kalendarz-konfiguracja", { detail: JSON.stringify(AsystentKonfiguracjaKalendarza.normalizujKonfiguracje()) }));
        jQuery.datepicker.setDefaults({ dateFormat: "yy-mm-dd" });
        jQuery(document).on("focusin", "#picker1", () => jQuery("#adm_czas").datepicker());
        jQuery(document).on("focusin", "#picker2", () => jQuery("#adm_czas1").datepicker());
        window.liczbaZmian = 0;
        jQuery("#forma").on("change", () => window.liczbaZmian++);
      </script></html>`;
    await strona.route("**/cmr/wavepanel/szko_term_adm.php*", trasa => trasa.fulfill({ contentType: "text/html", body: formularzCRM }));
    await strona.goto("http://lokalny.test/cmr/wavepanel/szko_term_adm.php?opc=add");
    const terminOd = strona.locator("#adm_czas");
    const terminDo = strona.locator("#adm_czas1");
    await terminOd.fill("2027-01-28");
    await strona.evaluate(() => document.getElementById("adm_czas1").focus());
    sprawdz.equal(await oknoKalendarza.isVisible(), false);
    await terminDo.click();
    sprawdz.deepEqual(await oknoKalendarza.locator(".ui-datepicker-month").allTextContents(), ["January", "February"]);
    sprawdz.equal(await terminDo.inputValue(), "");
    await strona.evaluate(() => { window.liczbaZmian = 0; });
    await dzien(0, 2).click();
    sprawdz.equal(await terminDo.inputValue(), "2027-01-02");
    sprawdz.equal(await strona.evaluate(() => window.liczbaZmian), 1);
    await terminDo.press("Escape");
    await strona.reload();
    sprawdz.equal(await oknoKalendarza.isVisible(), false);
    await strona.evaluate(() => { document.getElementById("adm_czas").value = "2026-12-31"; });
    await terminDo.click();
    sprawdz.deepEqual(await oknoKalendarza.locator(".ui-datepicker-year").allTextContents(), ["2026", "2027"]);
    sprawdz.equal(await strona.evaluate(() => !!jQuery.data(document.getElementById("adm_czas"), "datepicker")), false);
    sprawdz.equal(await terminDo.inputValue(), "");
    console.log("OK: potwierdzone mapowanie CRM, leniwa inicjalizacja, Termin do otwierany jako pierwszy, change i brak samootwierania");
    await terminDo.press("Escape");
    const ustawKonfiguracje = konfiguracja => strona.evaluate(zapis => {
      document.dispatchEvent(new CustomEvent("asystent-kalendarz-konfiguracja", { detail: JSON.stringify(AsystentKonfiguracjaKalendarza.normalizujKonfiguracje(zapis)) }));
    }, konfiguracja);
    // Ten sam zestaw ustawień w wyszukiwarce oraz formularzach dodawania i edycji.
    for (const adres of ["szko.php", "szko_term_adm.php?opc=add", "szko_term_adm.php?opc=edit"]) {
      await strona.goto("http://lokalny.test/cmr/wavepanel/" + adres);
      const wyszukiwarka = adres === "szko.php";
      const pole = strona.locator(wyszukiwarka ? "#lokalny-do" : "#adm_czas1");
      await pole.fill("2026-12-19");
      await pole.press("Tab");
      await strona.evaluate(() => {
        const pole = document.querySelector("#adm_czas1, #lokalny-do");
        window.oryginalnaInstancja = jQuery.data(pole, "datepicker");
      });
      for (const liczbaMiesiecy of [1, 2, 3]) for (const uklad of ["poziomy", "pionowy"]) {
        await ustawKonfiguracje({ liczbaMiesiecy, uklad });
        for (const szerokosc of [320, 370, 700, 1024]) {
          await strona.setViewportSize({ width: szerokosc, height: 720 });
          await pole.click();
          sprawdz.equal(await oknoKalendarza.locator(".ui-datepicker-month").count(), liczbaMiesiecy);
          sprawdz.deepEqual(await oknoKalendarza.locator(".ui-datepicker-year").allTextContents(), ["2026", "2027", "2027"].slice(0, liczbaMiesiecy));
          await sprawdzPozycje(pole);
          if (liczbaMiesiecy > 1) {
            const obszary = await oknoKalendarza.locator(".ui-datepicker-group").evaluateAll(grupy => grupy.map(grupa => grupa.getBoundingClientRect().toJSON()));
            for (let numer = 1; numer < obszary.length; numer++) sprawdz.ok(uklad === "poziomy" ? obszary[numer].left >= obszary[numer - 1].right : obszary[numer].top >= obszary[numer - 1].bottom);
          }
          await strona.screenshot({ path: sciezka.join(__dirname, `kalendarz-${wyszukiwarka ? "wyszukiwarka" : adres.includes("edit") ? "edycja" : "formularz"}-${liczbaMiesiecy}-${uklad}-${szerokosc}.png`) });
          await pole.press("Escape");
          sprawdz.equal(await pole.inputValue(), "2026-12-19");
        }
      }
      await ustawKonfiguracje({ tryb: "klasyczny", liczbaMiesiecy: 3, uklad: "pionowy" });
      const klasyczny = await strona.evaluate(() => {
        const pole = document.querySelector("#adm_czas1, #lokalny-do");
        const instancja = jQuery.data(pole, "datepicker");
        return { taSama: instancja === window.oryginalnaInstancja, adapter: !!jQuery.data(pole, "asystentKalendarz"),
          miesiace: jQuery(pole).datepicker("option", "numberOfMonths"), otwieranie: jQuery(pole).datepicker("option", "showOn") };
      });
      sprawdz.deepEqual(klasyczny, { taSama: true, adapter: false, miesiace: 1, otwieranie: "focus" });
      await pole.press("Tab");
      await pole.click();
      sprawdz.equal(await oknoKalendarza.isVisible(), true);
      await oknoKalendarza.evaluate(wezel => new Promise(zakoncz => jQuery(wezel).promise().done(() => zakoncz())));
      await strona.screenshot({ path: sciezka.join(__dirname, `kalendarz-klasyczny-${wyszukiwarka ? "wyszukiwarka" : adres.includes("edit") ? "edycja" : "formularz"}.png`) });
      await pole.press("Escape");
      await ustawKonfiguracje({ lokalizacje: { wyszukiwarkaSzkolen: false, terminDo: false } });
      sprawdz.equal(await pole.evaluate(pole => !!jQuery.data(pole, "asystentKalendarz")), false);
      await ustawKonfiguracje({ liczbaMiesiecy: 3, uklad: "pionowy" });
      await pole.click();
      await ustawKonfiguracje({ liczbaMiesiecy: 1 });
      sprawdz.equal(await oknoKalendarza.locator(".ui-datepicker-month").count(), 3);
      await pole.press("Escape"); await pole.click();
      sprawdz.equal(await oknoKalendarza.locator(".ui-datepicker-month").count(), 1);
      await pole.press("Escape");
      await strona.evaluate(() => { AsystentKalendarzCRM.odlacz(); AsystentKalendarzCRM.odlacz(); AsystentKalendarzCRM.uruchom(); AsystentKalendarzCRM.uruchom(); });
      await pole.click();
      sprawdz.equal(await oknoKalendarza.locator(".ui-datepicker-month").count(), 1);
      await pole.press("Escape");
    }
    console.log("OK: 72 konfiguracje widoku/układu/szerokości, zmiana bez reload, klasyczny, wyłączone lokalizacje, odłączenie i ponowne podłączenie");
    const przywracanie = await strona.evaluate(() => {
      const pole = document.createElement("input");
      const alternatywne = document.createElement("input");
      alternatywne.id = "test-przywracanie-alt";
      document.body.append(pole, alternatywne);
      const przedOtwarciem = () => ({ defaultDate: new Date(2026, 11, 1) });
      const ocenianie = () => [false, "oryginalna", "Opis CRM"];
      const zamkniecie = () => {};
      const wybor = () => {};
      const zmianaMiesiaca = () => {};
      const oryginalne = { numberOfMonths: [1, 3], showCurrentAtPos: 1, stepMonths: 2, showOn: "both", showAnim: "fadeIn",
        beforeShow: przedOtwarciem, beforeShowDay: ocenianie, onClose: zamkniecie, onSelect: wybor, onChangeMonthYear: zmianaMiesiaca,
        defaultDate: new Date(2026, 11, 1), minDate: new Date(2026, 0, 1), dateFormat: "dd.mm.yy", altField: "#test-przywracanie-alt" };
      jQuery(pole).datepicker(oryginalne);
      const instancja = jQuery.data(pole, "datepicker");
      const przycisk = instancja.trigger[0];
      let wywolania = 0;
      jQuery(przycisk).on("wlasneCRM", () => wywolania++);
      pole.value = "19.12.2026"; alternatywne.value = "Zachowaj";
      const stan = AsystentKalendarz.podlaczKalendarz(jQuery, pole);
      const tenSam = AsystentKalendarz.podlaczKalendarz(jQuery, pole) === stan;
      const kopia = jQuery(pole).clone(true, true)[0];
      const odrzuconoKopie = AsystentKalendarz.podlaczKalendarz(jQuery, kopia) === null;
      stan.odlacz(); stan.odlacz();
      jQuery(przycisk).trigger("wlasneCRM");
      const wynik = { tenSam, odrzuconoKopie, zachowaneOpcje: Object.entries(oryginalne).every(([nazwa, wartosc]) => jQuery(pole).datepicker("option", nazwa) === wartosc),
        zachowanaInstancja: instancja === jQuery.data(pole, "datepicker"), zachowanyPrzycisk: instancja.trigger[0] === przycisk, wywolania,
        wartosc: pole.value, alternatywna: alternatywne.value, klasa: pole.classList.contains("asystent-crm-pole-kalendarza") };
      pole.remove(); alternatywne.remove();
      return wynik;
    });
    sprawdz.deepEqual(przywracanie, { tenSam: true, odrzuconoKopie: true, zachowaneOpcje: true, zachowanaInstancja: true, zachowanyPrzycisk: true,
      wywolania: 1, wartosc: "19.12.2026", alternatywna: "Zachowaj", klasa: false });
    console.log("OK: przywracanie dokładnych opcji i callbacków CRM, formatu, instancji, przycisku z handlerem i altField; idempotencja");
    sprawdz.deepEqual(bledy, []);
    console.log("OK: nad/pod polem, prawa/dolna krawędź, scroll, resize i wąski viewport; brak błędów JS");
  } finally { await przegladarka.close(); }
})().catch(blad => { console.error(blad); process.exitCode = 1; });

