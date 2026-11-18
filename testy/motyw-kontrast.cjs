"use strict";
const sprawdz = require("node:assert/strict");
const pliki = require("node:fs");
const sciezka = require("node:path");
const { chromium: silnik } = require(process.env.ASYSTENT_PLAYWRIGHT || "playwright");
const katalog = sciezka.resolve(__dirname, "..");
const wyniki = sciezka.join(__dirname, "motyw-kontrast");
const przed = process.argv.includes("--przed");
const etap = przed ? "przed" : "po";
const adresCRM = "https://crm-semper.pl/cmr/wavepanel/";
const podstrony = ["index.php", "szko.php", "szko.php?id=1", "terminy.php", "uczestnicy.php", "klienci.php", "uczestnik_dodaj.php", "szko_term_adm.php", "kalendarz.php", "dyplomy.php"];
const tytuly = ["Strona główna", "Szkolenia", "Szczegóły szkolenia", "Terminy", "Uczestnicy", "Klienci", "Dodawanie", "Edycja", "Kalendarze", "Generowanie dyplomów"];
function modelStrony(tytul) {
  // Celowo konfliktowe reguły odtwarzają znane selektory CRM; to nie kopia produkcji.
  return `<!doctype html><html lang="pl"><meta charset="utf-8"><style>
  body{margin:0;font:14px Arial;background:#eee;color:#222}.body{min-height:1400px}
  .top,.main,.body_foot,#menu{background-image:repeating-linear-gradient(35deg,#eee 0 1px,#fff 1px 3px)}
  .top{padding:18px}.top::after{content:"";display:block;height:3px;background-image:linear-gradient(#fff,#ddd)}
  .main{padding:18px;width:850px;box-sizing:border-box}.menu{padding:12px;background:#ddd}.menu a{margin-right:24px}
  .lista{width:100%;border-collapse:collapse;background:#fff}.lista td,.lista th{padding:8px;border:1px solid #bbb;text-align:left}
  .lista .td,.lista .tdr,.lista .tdc2,.lista .tbr,.lista .neutralna{background:#fafafa;color:#eee}
  .lista tr.pasek{background:#f6f6f6}.lista .status-rozowy{background:#ff69b4}.lista .status-granatowy{background:navy}
  th{background:#ddd}.ikona-crm{display:inline-block;width:14px;height:14px;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='14' height='14'%3E%3Ccircle cx='7' cy='7' r='6' fill='%23006f50'/%3E%3C/svg%3E")}
  input,select,textarea,button{padding:6px;border:1px solid #888}input,textarea,select{background:#fff;color:#222}label{display:block;margin:10px 0}
  .chosen-container{display:inline-block;width:290px}.chosen-single,.chosen-drop,.chosen-choices{display:block;padding:8px;background:linear-gradient(white,#eee);border:1px solid #aaa;color:#444}
  .chosen-results{list-style:none;padding:0;margin:0}.chosen-results li{padding:5px}.highlighted{background:linear-gradient(#3875d7,#2a62bc);color:white}
  .chosen-results .disabled-result{color:#aaa}.chosen-container .no-results{background:#eee}.chosen-disabled{opacity:.5}
  .chosen-drop[hidden]{display:none}.body_foot{padding:14px}.info_green2{padding:10px;background:#dfd;color:#143}
  .pomoc-crm{color:#555}.polprzezroczysty{background:rgba(255,255,255,.12);color:rgba(233,240,236,.95);padding:8px}
  </style><link rel="stylesheet" href="${adresCRM}lokalne/jquery-ui.css">
  <div class="body"><div class="top"><b data-pomiar="Pasek górny">CRM SEMPER · lokalny model</b></div>
  <nav class="menu main_menu" id="menu23"><a data-pomiar="Nawigacja" href="#">Start</a><a href="#">Szkolenia</a><a href="#">Klienci</a></nav>
  <main class="main"><h1>${tytul}</h1><p>Dane syntetyczne · bez połączenia z produkcją</p>
  <table class="lista"><thead><tr><th data-pomiar="Nagłówek tabeli">Szkolenie</th><th>Termin</th><th>Status / hotel</th></tr></thead><tbody>
  <tr class="pasek"><td class="td" data-pomiar="Komórka .td">Szkolenie A</td><td class="tdr" data-pomiar="Komórka .tdr">12.11.2026</td><td class="tdc2" data-pomiar="Komórka .tdc2">Potwierdzone</td></tr>
  <tr class="pasek"><td class="tbr" data-pomiar="Komórka .tbr">Szkolenie B</td><td class="neutralna" data-pomiar="Neutralna klasa CRM">13.11.2026</td><td bgcolor="FFFFFF" data-pomiar="Białe bgcolor">Wolne miejsca</td></tr>
  <tr><td style="background:#fff!important;color:#eee!important" data-pomiar="Białe inline important">Szkolenie C</td><td><a data-pomiar="Link w tabeli" href="#">Szczegóły</a> <span class="ikona-crm" title="Informacja"></span></td><td>Neutralna komórka</td></tr>
  <tr style="background:#ffe080"><td><a data-pomiar="Opiekun w kolorowym wierszu" href="#" style="color:white"><span>Opiekun A</span></a></td><td>14.11.2026</td><td>Kontakt</td></tr>
  <tr><td class="status-rozowy" data-pomiar="Różowy status z klasy"><font color="white">Hotel A</font></td><td style="background:navy" data-pomiar="Granatowy status inline"><a href="#" style="color:#222">Hotel B</a></td><td style="background:rgba(255,105,180,.7)" data-pomiar="Półprzezroczysty status">Hotel C</td></tr>
  <tr class="asystent-crm-zgodny"><td data-pomiar="Status sukcesu">✓ Zgodny</td><td>15.11.2026</td><td>Gotowe</td></tr>
  <tr class="asystent-crm-weryfikacja"><td data-pomiar="Status ostrzeżenia">! Sprawdź</td><td>16.11.2026</td><td>Weryfikacja</td></tr>
  <tr class="asystent-crm-brak"><td data-pomiar="Status błędu">× Brak</td><td>17.11.2026</td><td>Brak</td></tr>
  <tr id="wiersz-wyboru"><td data-pomiar="Zaznaczany wiersz"><input id="zaznacz" type="checkbox">Szkolenie D</td><td>18.11.2026</td><td>Do wyboru</td></tr>
  </tbody></table>
  <form><label data-pomiar="Etykieta formularza">Nazwa <input id="test-nazwa" data-pomiar="Pole formularza" value="Wartość robocza"></label>
  <label>Data <input id="data" value="2026-11-12"></label><label>Uwagi <textarea data-pomiar="Textarea">Treść robocza</textarea></label>
  <select data-pomiar="Select"><option>Opcja A</option></select><input disabled data-pomiar="Pole nieaktywne" value="Nieaktywne">
  <input aria-invalid="true" data-pomiar="Pole błędne" value="Błąd"><label><input type="radio" checked name="tryb">Tryb A</label>
  <button type="button" id="przycisk" data-pomiar="Przycisk CRM">Filtruj</button><input type="submit" value="Szukaj" data-pomiar="Przycisk submit"></form>
  <div class="chosen-container"><a href="#" class="chosen-single" data-pomiar="Chosen zamknięty">Klient A <div><b></b></div></a>
  <div class="chosen-drop"><div class="chosen-search"><input data-pomiar="Chosen wyszukiwanie" value="Klient"></div><ul class="chosen-results">
  <li class="active-result highlighted" data-pomiar="Chosen podświetlony">Klient A</li><li class="active-result" data-pomiar="Chosen wynik">Klient B <span class="asystent-klient-nip" data-pomiar="Chosen NIP">0000000000</span></li>
  <li class="result-selected" data-pomiar="Chosen zaznaczony">Klient C</li><li class="disabled-result" data-pomiar="Chosen nieaktywny">Niedostępny</li><li class="no-results" data-pomiar="Chosen brak wyników">Brak wyników</li></ul></div></div>
  <p class="info_green2" data-pomiar="Komunikat sukcesu">Gotowe</p><p class="error" data-pomiar="Komunikat błędu">Sprawdź dane</p>
  <p class="polprzezroczysty" data-pomiar="Tekst i tło z alfa">Próbka przezroczystości</p><div id="menu"><span data-pomiar="Kontener boczny">Nawigacja boczna</span></div>
  <div id="kalendarz"></div></main><footer class="body_foot" data-pomiar="Stopka">Stopka CRM</footer></div>
  <script src="${adresCRM}lokalne/jquery.js"></script><script src="${adresCRM}lokalne/jquery-ui.js"></script>
  <script>jQuery('#data').datepicker();jQuery('#kalendarz').datepicker({defaultDate:new Date(2026,10,12),minDate:new Date(2026,10,3)});
  document.querySelector('form').addEventListener('submit',zdarzenie=>{zdarzenie.preventDefault();throw Error('Niedozwolony zapis')});
  document.querySelector('.chosen-single').addEventListener('click',zdarzenie=>{zdarzenie.preventDefault();const lista=document.querySelector('.chosen-drop');lista.hidden=!lista.hidden});</script></html>`;
}
// Funkcja działa w przeglądarce: składa alfa i opacity od potomka aż do tła dokumentu.
function zmierzElement(element, rodzaj = "tekst") {
  const odczytaj = kolor => {
    const liczby = kolor.match(/[\d.]+/g)?.map(Number);
    if (!liczby || liczby.length < 3) throw Error("Nieobsługiwany kolor: " + kolor);
    return [...liczby.slice(0, 3), liczby[3] ?? 1];
  };
  const naloz = (wierzch, spod) => {
    const alfa = wierzch[3] + spod[3] * (1 - wierzch[3]);
    return [...wierzch.slice(0, 3).map((kanal, indeks) => alfa ? (kanal * wierzch[3] + spod[indeks] * spod[3] * (1 - wierzch[3])) / alfa : 0), alfa];
  };
  const styl = getComputedStyle(element);
  const lancuch = [];
  // Akcent natywnego checkboxa porównujemy z otoczeniem kontrolki;
  // background-color z UA nie opisuje malowania zaznaczonego checkboxa.
  for (let przodek = rodzaj === "akcent" ? element.parentElement : element; przodek; przodek = przodek.parentElement || przodek.getRootNode().host) lancuch.push(przodek);
  const zloz = kolor => {
    let wynik = kolor;
    for (const przodek of lancuch) {
      const obliczony = getComputedStyle(przodek);
      wynik = naloz(wynik, odczytaj(obliczony.backgroundColor));
      wynik[3] *= Number(obliczony.opacity);
    }
    return naloz(wynik, [255, 255, 255, 1]);
  };
  const tlo = zloz([0, 0, 0, 0]);
  const tekst = zloz(odczytaj(rodzaj === "obramowanie" ? styl.borderTopColor : rodzaj === "focus" ? styl.outlineColor : rodzaj === "akcent" ? styl.accentColor : styl.color));
  const luminancja = kolor => kolor.slice(0, 3).map(kanal => kanal / 255).map(kanal => kanal <= .04045 ? kanal / 12.92 : ((kanal + .055) / 1.055) ** 2.4).reduce((suma, kanal, indeks) => suma + kanal * [.2126, .7152, .0722][indeks], 0);
  const jasnosci = [luminancja(tekst), luminancja(tlo)].sort((pierwsza, druga) => druga - pierwsza);
  const stosunek = (jasnosci[0] + .05) / (jasnosci[1] + .05);
  const szesnastkowy = kolor => "#" + kolor.slice(0, 3).map(kanal => Math.round(kanal).toString(16).padStart(2, "0")).join("").toUpperCase();
  const rozmiar = parseFloat(styl.fontSize);
  const minimum = rodzaj !== "tekst" || rozmiar >= 24 || rozmiar >= 18.66 && Number(styl.fontWeight) >= 700 ? 3 : 4.5;
  let widocznosc = 1;
  const niepewne = lancuch.some(przodek => {
    const obliczony = getComputedStyle(przodek);
    const obrazWidoczny = widocznosc > .001 && obliczony.backgroundImage !== "none";
    widocznosc *= 1 - odczytaj(obliczony.backgroundColor)[3] * Number(obliczony.opacity);
    return obrazWidoczny;
  });
  return { tekst: szesnastkowy(tekst), tlo: szesnastkowy(tlo), kontrast: Number(stosunek.toFixed(3)), minimum, wynik: niepewne ? "KONTROLA WIZUALNA" : stosunek >= minimum ? "PASS" : "FAIL" };
}
(async () => {
  pliki.mkdirSync(wyniki, { recursive: true });
  const profil = pliki.mkdtempSync(sciezka.join(__dirname, ".profil-kontrastu-"));
  let kontekst;
  try {
    kontekst = await silnik.launchPersistentContext(profil, {
      executablePath: process.env.ASYSTENT_CHROME || "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true,
      ignoreDefaultArgs: ["--disable-extensions"], args: ["--enable-unsafe-extension-debugging", "--disable-background-networking", "--disable-component-update", "--host-resolver-rules=MAP * ~NOTFOUND"]
    });
    const zadaniaZapisu = [];
    const bledy = [];
    kontekst.on("page", strona => strona.on("pageerror", blad => bledy.push(blad.message)));
    await kontekst.route("**/*", trasa => {
      const adres = new URL(trasa.request().url());
      if (trasa.request().method() !== "GET") zadaniaZapisu.push(trasa.request().method());
      if (adres.pathname.includes("/lokalne/")) {
        const plik = sciezka.join(__dirname, "biblioteki", sciezka.basename(adres.pathname));
        return pliki.existsSync(plik) ? trasa.fulfill({ path: plik }) : trasa.abort();
      }
      if (!adres.href.startsWith(adresCRM)) return trasa.abort();
      return trasa.fulfill({ contentType: "text/html", body: modelStrony(tytuly[podstrony.indexOf(adres.href.slice(adresCRM.length))] || "CRM") });
    });
    const sesja = await kontekst.browser().newBrowserCDPSession();
    await sesja.send("Extensions.loadUnpacked", { path: katalog });
    const robotnik = kontekst.serviceWorkers()[0] || await kontekst.waitForEvent("serviceworker");
    await robotnik.evaluate(async () => {
      for (let proba = 0; proba < 100 && !(await chrome.storage.local.get("asystentUstawienia")).asystentUstawienia; proba++) await new Promise(rozwiaz => setTimeout(rozwiaz, 20));
      await chrome.storage.local.set({ asystentMotywCRM: { crm: "dark-emerald", panel: "dopasuj" }, asystentUstawienia: { trybPanelu: "plywajacy" } });
    });
    const strona = await kontekst.newPage();
    const raport = [];
    const pomiar = async (nazwa, selektor, rodzaj = "tekst") => {
      const element = strona.locator(selektor).first();
      raport.push({ element: nazwa, ...await element.evaluate(zmierzElement, rodzaj) });
    };
    for (const szerokosc of [1280, 1440, 1920]) {
      await strona.setViewportSize({ width: szerokosc, height: 1400 });
      await strona.goto(adresCRM + "szko.php");
      await strona.waitForFunction(() => document.documentElement.dataset.asystentCrmMotyw === "dark-emerald");
      await strona.locator("#asystent-crm-panel #przelacz-motyw").waitFor();
      await strona.evaluate(() => scrollTo(0, 0));
      await strona.screenshot({ path: sciezka.join(wyniki, `${etap}-${szerokosc}.png`) });
      if (szerokosc !== 1440) continue;
      for (const element of await strona.locator("[data-pomiar]").all()) {
        const nazwa = await element.getAttribute("data-pomiar");
        const potomkowie = await element.locator("a, font, span:not(.ikona-crm)").all();
        raport.push({ element: nazwa, ...await element.evaluate(zmierzElement) });
        for (let indeks = 0; indeks < potomkowie.length; indeks++) raport.push({ element: `${nazwa} / potomek ${indeks + 1}`, ...await potomkowie[indeks].evaluate(zmierzElement) });
      }
      for (const [nazwa, selektor] of [["Kalendarz nagłówek", "#kalendarz .ui-datepicker-title"], ["Kalendarz dzień tygodnia", "#kalendarz th"], ["Kalendarz dzień", "#kalendarz td a"], ["Kalendarz nieaktywny", "#kalendarz .ui-state-disabled span"], ["Kalendarz wybrany", "#kalendarz .ui-state-active"], ["Panel pole", "#asystent-crm-panel #faktyczna"], ["Panel przycisk", "#asystent-crm-panel #analizuj-liste"], ["Panel pomoc", "#asystent-crm-panel .pomoc"]]) await pomiar(nazwa, selektor);
      await pomiar("Obramowanie pola", "#test-nazwa", "obramowanie");
      await strona.locator("#test-nazwa").focus();
      await strona.keyboard.press("Tab");
      await pomiar("Focus pola", "#data", "focus");
      sprawdz.equal(await strona.locator("#data").evaluate(element => getComputedStyle(element).outlineStyle !== "none"), true, "Focus ma widoczny obrys");
      await strona.locator(".td").hover();
      await pomiar("Wiersz hover", ".td");
      await strona.locator(".lista a").first().hover();
      await pomiar("Link hover", ".lista a");
      await strona.locator("#przycisk").hover();
      await pomiar("Przycisk hover", "#przycisk");
      await strona.locator('input[type="submit"]').hover();
      await pomiar("Submit hover", 'input[type="submit"]');
      await strona.locator("#zaznacz").check();
      await strona.mouse.move(1000, 20);
      await pomiar("Wiersz checked", "#wiersz-wyboru td");
      await strona.locator("#wiersz-wyboru").evaluate(element => element.setAttribute("aria-selected", "true"));
      await pomiar("Wiersz selected", "#wiersz-wyboru td");
      await strona.locator("#kalendarz td a").first().hover();
      await pomiar("Kalendarz hover", "#kalendarz td a");
      if (!przed) {
        const koloryStatusow = await strona.locator(".status-rozowy").evaluate(element => getComputedStyle(element).backgroundColor);
        sprawdz.equal(koloryStatusow, "rgb(255, 105, 180)", "Kolor statusu z klasy zachowany");
        sprawdz.equal(await strona.locator(".ikona-crm").evaluate(element => getComputedStyle(element).backgroundImage !== "none"), true, "Obrazek ikony zachowany");
        sprawdz.equal(await strona.locator(".top").evaluate(element => getComputedStyle(element, "::after").backgroundImage), "none", "Tekstura pseudoelementu usunięta");
        sprawdz.equal(await strona.locator("#wiersz-wyboru td").first().evaluate(element => getComputedStyle(element).backgroundColor), "rgb(36, 88, 62)");
        await strona.locator(".status-rozowy").evaluate(element => element.className = "status-granatowy");
        await strona.waitForFunction(() => getComputedStyle(document.querySelector('.status-granatowy font')).color === 'rgb(255, 255, 255)');
        await pomiar("Dynamiczna zmiana klasy statusu", ".status-granatowy font");
        await strona.locator(".status-granatowy").evaluate(element => element.style.backgroundColor = "rgba(255, 105, 180, .5)");
        await strona.waitForTimeout(50);
        await pomiar("Dynamiczna zmiana alfa statusu", ".status-granatowy font");
        await strona.locator(".status-granatowy").hover();
        await pomiar("Status z alfa hover", ".status-granatowy font");
        await strona.locator(".status-granatowy").evaluate(element => element.parentElement.setAttribute("aria-selected", "true"));
        await strona.mouse.move(1000, 20);
        await pomiar("Status z alfa selected", ".status-granatowy font");
        await strona.locator("#przycisk").hover();
        await pomiar("Obramowanie przycisku hover", "#przycisk", "obramowanie");
        await pomiar("Akcent checkboxa", "#zaznacz", "akcent");
        await pomiar("Obramowanie błędnego pola", '[aria-invalid="true"]', "obramowanie");
        await pomiar("Obramowanie Chosen", ".chosen-single", "obramowanie");
        await pomiar("Obramowanie wybranej daty", "#kalendarz .ui-state-active", "obramowanie");
        await strona.locator("#przycisk").focus();
        await strona.mouse.move(1000, 20);
        await strona.keyboard.down("Space");
        await pomiar("Przycisk active", "#przycisk");
        await strona.keyboard.up("Space");
        await strona.evaluate(() => {
          const probki = document.createElement("div");
          probki.innerHTML = '<p style="opacity:.9;background:rgba(255,255,255,.1)"><span id="probka-opacity" style="color:rgba(233,240,236,.95)">Próbka opacity i alfa</span></p><span id="probka-ikony" class="icon_des">ⓘ</span><div class="chosen-container chosen-disabled"><a class="chosen-single"><span id="chosen-nieaktywny">Nieaktywny Chosen</span></a></div>';
          document.querySelector(".main").append(probki);
          const komorka = document.querySelector("#wiersz-wyboru td:last-child");
          komorka.id = "kolorowa-zaznaczona"; komorka.style.backgroundColor = "#ff69b4";
          document.querySelector('.lista tr:first-child + tr td').insertAdjacentHTML('beforeend', '<a id="neutralny-link-inline" href="#" style="color:#222!important"> Link inline</a><span id="neutralny-span-inline" style="color:#222!important"> Tekst inline</span>');
        });
        await strona.waitForFunction(() => document.getElementById("kolorowa-zaznaczona").dataset.asystentMotywTekst === "ciemny");
        await pomiar("Opacity przodka i alfa tekstu", "#probka-opacity");
        await pomiar("Ikona informacyjna tekstowa", "#probka-ikony", "ikona");
        await pomiar("Chosen nieaktywny widget", "#chosen-nieaktywny");
        await pomiar("Neutralny link inline important", "#neutralny-link-inline");
        await pomiar("Neutralny tekst inline important", "#neutralny-span-inline");
        await pomiar("Kolorowa komórka w zaznaczonym wierszu", "#kolorowa-zaznaczona");
        await strona.emulateMedia({ media: "print" });
        sprawdz.deepEqual(await strona.locator('[data-pomiar="Białe inline important"]').evaluate(element => [element.style.getPropertyPriority("background-color"), element.style.getPropertyPriority("color"), getComputedStyle(element).backgroundColor]), ["important", "important", "rgb(255, 255, 255)"], "Druk przywraca oryginalne priorytety inline");
        await strona.emulateMedia({ media: "screen" });
        await strona.locator(".chosen-single").first().click();
        sprawdz.equal(await strona.locator(".chosen-drop").isVisible(), false);
        await strona.locator(".chosen-single").first().click();
        sprawdz.equal(await strona.locator(".chosen-drop").isVisible(), true);
        const geometria = () => strona.locator(".lista td").evaluateAll(elementy => elementy.map(element => [element.offsetWidth, element.offsetHeight]));
        const przedZmiana = await geometria();
        await robotnik.evaluate(() => chrome.storage.local.set({ asystentMotywCRM: { crm: "oryginalny", panel: "dopasuj" } }));
        await strona.waitForFunction(() => !document.documentElement.hasAttribute("data-asystent-crm-motyw"));
        sprawdz.equal(await strona.locator(".top").evaluate(element => getComputedStyle(element).backgroundImage !== "none"), true, "Oryginalna tekstura wraca");
        sprawdz.equal(await strona.locator('[data-pomiar="Białe inline important"]').evaluate(element => element.style.getPropertyPriority("background-color")), "important", "Oryginalny priorytet inline wraca");
        sprawdz.deepEqual(await geometria(), przedZmiana, "Geometria tabel bez zmian");
        sprawdz.equal(await strona.locator("#test-nazwa").inputValue(), "Wartość robocza");
        await robotnik.evaluate(() => chrome.storage.local.set({ asystentMotywCRM: { crm: "dark-emerald", panel: "dopasuj" } }));
      }
    }
    if (!przed) {
      await strona.setViewportSize({ width: 1440, height: 900 });
      for (const szerokosc of [1280, 1440, 1920]) for (let indeks = 0; indeks < podstrony.length; indeks++) {
        await strona.setViewportSize({ width: szerokosc, height: 900 });
        await strona.goto(adresCRM + podstrony[indeks]);
        await strona.waitForFunction(() => document.documentElement.dataset.asystentCrmMotyw === "dark-emerald");
        sprawdz.equal(await strona.locator("h1").textContent(), tytuly[indeks]);
        await pomiar(`Model ${tytuly[indeks]} ${szerokosc}px / komórka`, ".td");
        await strona.evaluate(() => scrollTo(0, 500));
        sprawdz.ok(await strona.evaluate(() => scrollY > 0));
      }
      await strona.goto(adresCRM + "druk_dyplom.php");
      sprawdz.equal(await strona.locator("html").getAttribute("data-asystent-crm-motyw"), null);
    }
    sprawdz.deepEqual(zadaniaZapisu, []);
    sprawdz.deepEqual(bledy, []);
    pliki.writeFileSync(sciezka.join(wyniki, `${etap}.json`), JSON.stringify(raport, null, 2) + "\n");
    const poprzedni = przed ? [] : JSON.parse(pliki.readFileSync(sciezka.join(wyniki, "przed.json"), "utf8"));
    const tabela = raport.map(pomiar => {
      const stary = poprzedni.find(wiersz => wiersz.element === pomiar.element);
      return `| ${pomiar.element} | ${stary ? stary.kontrast.toFixed(2) + " · " + stary.wynik : "—"} | ${pomiar.tekst} | ${pomiar.tlo} | ${pomiar.kontrast.toFixed(2)}:1 | ${pomiar.minimum}:1 | ${pomiar.wynik} |`;
    });
    pliki.writeFileSync(sciezka.join(wyniki, `raport-${etap}.md`), `# Kontrast Dark Emerald — ${etap}\n\nLokalny model, rzeczywiste obliczone style Chrome, syntetyczne dane. Przezroczystość i opacity składane z tłem przodków. Obrazki tła wymagają kontroli wizualnej.\n\n| Element | Przed: kontrast · wynik | Tekst po złożeniu | Tło po złożeniu | Kontrast | Minimum | Wynik |\n| --- | --- | --- | --- | --- | --- | --- |\n${tabela.join("\n")}\n`);
    const bledne = raport.filter(pomiar => pomiar.wynik !== "PASS");
    console.log(`${etap}: ${raport.length - bledne.length}/${raport.length} PASS; raport: testy/motyw-kontrast/raport-${etap}.md`);
    if (!przed) sprawdz.deepEqual(bledne, [], "Wszystkie mierzone kombinacje muszą przejść kontrast");
  } finally {
    await kontekst?.close();
    const cel = sciezka.resolve(profil);
    sprawdz.ok(cel.startsWith(sciezka.resolve(__dirname) + sciezka.sep + ".profil-kontrastu-"));
    pliki.rmSync(cel, { recursive: true, force: true });
  }
})().catch(blad => { console.error(blad); process.exitCode = 1; });
