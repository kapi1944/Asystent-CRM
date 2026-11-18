(() => {
  "use strict";
  const element = nazwa => document.getElementById(nazwa);
  const asystent = globalThis.AsystentCRM;
  const wersja = chrome.runtime.getManifest().version;
  let polaczono = false;
  let raport = null;
  const personalizacja = globalThis.AsystentLogoCRM;
  const kalendarz = globalThis.AsystentKonfiguracjaKalendarza;
  const opiekunowie = globalThis.AsystentKonfiguracjaOpiekunow;
  const motyw = globalThis.AsystentMotywCRM;
  function pokazKonfiguracjeMotywu(zapis) {
    const konfiguracja = motyw.normalizujKonfiguracje(zapis);
    element("motyw-crm").value = konfiguracja.crm;
    element("motyw-panelu").value = konfiguracja.panel;
    element("wybory-motywu").disabled = false;
  }
  element("wybory-motywu").addEventListener("change", async zdarzenie => {
    const zmiana = zdarzenie.target.id === "motyw-crm" ? { crm: element("motyw-crm").value } : { panel: element("motyw-panelu").value };
    try {
      await motyw.zapiszKonfiguracje(zmiana);
      element("stan-motywu").textContent = "Zapisano wygląd. Zmiana działa bez odświeżania CRM.";
    } catch { element("stan-motywu").textContent = "Nie udało się zapisać wyglądu. Spróbuj ponownie."; }
  });
  function pokazKonfiguracjeOpiekunow(zapis) {
    const konfiguracja = opiekunowie.normalizujKonfiguracje(zapis);
    element("opiekunowie-wlaczone").checked = konfiguracja.wlaczone;
    for (const [klucz, wartosc] of Object.entries(konfiguracja.mapowanie)) element("opiekun-" + klucz).value = wartosc;
    element("wybory-opiekunow").disabled = false;
  }
  element("zapisz-opiekunow").addEventListener("click", async () => {
    try {
      const konfiguracja = opiekunowie.normalizujKonfiguracje({ wlaczone: element("opiekunowie-wlaczone").checked,
        mapowanie: Object.fromEntries(["dawid", "iza", "kamila", "kasia"].map(klucz => [klucz, element("opiekun-" + klucz).value])) });
      await chrome.storage.local.set({ asystentOpiekunowieCRM: konfiguracja });
      element("stan-opiekunow").textContent = "Zapisano. Skróty zmienią się w otwartych wyszukiwarkach CRM bez odświeżania.";
    } catch { element("stan-opiekunow").textContent = "Nie udało się zapisać skrótów opiekunów."; }
  });
  function konfiguracjaKalendarza() {
    return kalendarz.normalizujKonfiguracje({ tryb: element("kalendarz-klasyczny").checked ? "klasyczny" : "ulepszony",
      liczbaMiesiecy: Number(element("kalendarz-miesiace").value), uklad: element("kalendarz-pionowy").checked ? "pionowy" : "poziomy",
      lokalizacje: Object.fromEntries(["wyszukiwarkaSzkolen", "terminOd", "terminDo"].map(nazwa => [nazwa, element("kalendarz-" + nazwa).checked])) });
  }
  function pokazPodgladKalendarza() {
    const konfiguracja = konfiguracjaKalendarza();
    element("kalendarz-opcje").disabled = konfiguracja.tryb === "klasyczny";
    element("kalendarz-orientacja").disabled = konfiguracja.liczbaMiesiecy === 1;
    const podglad = element("kalendarz-podglad");
    podglad.replaceChildren();
    podglad.dataset.uklad = konfiguracja.uklad;
    if (konfiguracja.tryb === "klasyczny") {
      podglad.textContent = "Oryginalny kalendarz CRM — ustawienia układu nie są stosowane.";
      return;
    }
    const dzisiaj = new Date();
    for (let numer = 0; numer < konfiguracja.liczbaMiesiecy; numer++) {
      const miesiac = document.createElement("div");
      miesiac.textContent = new Date(dzisiaj.getFullYear(), dzisiaj.getMonth() + numer, 1).toLocaleDateString("pl-PL", { month: "long", year: "numeric" });
      podglad.append(miesiac);
    }
  }
  function pokazKonfiguracjeKalendarza(zapis) {
    const konfiguracja = kalendarz.normalizujKonfiguracje(zapis);
    element("kalendarz-" + konfiguracja.tryb).checked = true;
    element("kalendarz-" + konfiguracja.uklad).checked = true;
    element("kalendarz-miesiace").value = konfiguracja.liczbaMiesiecy;
    for (const [nazwa, wlaczona] of Object.entries(konfiguracja.lokalizacje)) element("kalendarz-" + nazwa).checked = wlaczona;
    element("wybory-kalendarza").disabled = false;
    pokazPodgladKalendarza();
  }
  element("wybory-kalendarza").addEventListener("change", pokazPodgladKalendarza);
  element("zapisz-kalendarz").addEventListener("click", async () => {
    try {
      await chrome.storage.local.set({ asystentKalendarzCRM: konfiguracjaKalendarza() });
      element("stan-kalendarza").textContent = "Zapisano. Układ zmieni się przy następnym otwarciu kalendarza, bez odświeżania CRM.";
    } catch { element("stan-kalendarza").textContent = "Nie udało się zapisać ustawień kalendarza."; }
  });
  chrome.storage.onChanged.addListener((zmiany, obszar) => {
    if (obszar === "local" && zmiany.asystentMotywCRM) pokazKonfiguracjeMotywu(zmiany.asystentMotywCRM.newValue);
    if (obszar === "local" && zmiany.asystentKalendarzCRM) pokazKonfiguracjeKalendarza(zmiany.asystentKalendarzCRM.newValue);
    if (obszar === "local" && zmiany.asystentOpiekunowieCRM) pokazKonfiguracjeOpiekunow(zmiany.asystentOpiekunowieCRM.newValue);
  });
  function pokazPodgladLogo() {
    element("logo-podglad-nazwa").textContent = `[${personalizacja.normalizujNazwe(element("logo-nazwa").value)}]`;
    const tresc = element("logo-podglad").firstElementChild;
    tresc.style.transform = `scale(${Math.min(1, element("logo-podglad").clientWidth / tresc.scrollWidth)})`;
  }
  function konfiguracjaLogo() {
    return { wlaczone: element("logo-wlaczone").checked,
      wyswietlanaNazwa: personalizacja.normalizujNazwe(element("logo-nazwa").value) };
  }
  function pokazKonfiguracjeLogo(zapis) {
    const konfiguracja = personalizacja.odczytajKonfiguracje(zapis);
    element("logo-wlaczone").checked = konfiguracja.wlaczone;
    element("logo-nazwa").value = konfiguracja.wyswietlanaNazwa;
    pokazPodgladLogo();
    element("wybory-logo").disabled = false;
  }
  async function zapiszLogo() {
    try {
      const konfiguracja = konfiguracjaLogo();
      await chrome.storage.local.set({ asystentLogoCRM: konfiguracja });
      pokazKonfiguracjeLogo(konfiguracja);
      element("stan-logo").textContent = "Zapisano personalizację. Zmiana działa bez odświeżania CRM.";
    } catch { element("stan-logo").textContent = "Nie udało się zapisać personalizacji. Spróbuj ponownie."; }
  }
  element("logo-nazwa").addEventListener("input", pokazPodgladLogo);
  element("zapisz-logo").addEventListener("click", () => { void zapiszLogo(); });
  new ResizeObserver(pokazPodgladLogo).observe(element("logo-podglad"));
  element("wersja").textContent = "Wersja: " + wersja;
  async function odczytaj() {
    try {
      const zapis = await chrome.storage.local.get(null);
      const ustawienia = zapis.asystentUstawienia || {};
      pokazKonfiguracjeMotywu(zapis.asystentMotywCRM);
      element("stan-motywu").textContent = "Wygląd jest zapisywany tylko w tym profilu Chrome. Domyślnie CRM zachowuje oryginalny motyw.";
      pokazKonfiguracjeLogo(zapis.asystentLogoCRM);
      pokazKonfiguracjeKalendarza(zapis.asystentKalendarzCRM);
      pokazKonfiguracjeOpiekunow(zapis.asystentOpiekunowieCRM);
      element("stan-opiekunow").textContent = "Konfiguracja jest zapisywana tylko w tym profilu Chrome.";
      element("stan-kalendarza").textContent = "Konfiguracja jest zapisywana tylko w tym profilu Chrome.";
      element("stan-logo").textContent = "Personalizacja jest zapisywana tylko w tym profilu Chrome.";
      element("tryb-panelu").value = ustawienia.trybPanelu || (Object.keys(zapis).length ? "plywajacy" : chrome.sidePanel?.open ? "boczny" : "plywajacy");
      element("tryb-interfejsu").value = ustawienia.trybInterfejsu || (ustawienia.trybDiagnostyczny || ustawienia.diagnostyka ? "zaawansowany" : "standardowy");
      element("szablony").checked = Object.keys(zapis).length > 0 && ustawienia.domyslneSzablonySemper !== false;
      element("stan-konfiguracji").textContent = ustawienia.konfiguracjaZakonczona ? "Konfiguracja zakończona. Możesz zmienić wybór." : Object.keys(zapis).length && ustawienia.konfiguracjaZakonczona !== false ? "Zachowano wcześniejsze ustawienia. Zmiany zapiszesz przyciskiem poniżej." : "Przygotuj Asystenta do pracy w pięciu krokach.";
      element("tryb-panelu").querySelector('[value="boczny"]').disabled = !chrome.sidePanel?.open;
      element("wybory").disabled = false;
    } catch {
      element("stan-motywu").textContent = "Nie można odczytać wyglądu. Nie zapisano zmian.";
      element("stan-konfiguracji").textContent = "Nie można odczytać pamięci. Nie zapisano zmian. Sprawdź rozszerzenie w Chrome.";
      element("stan-logo").textContent = "Nie można odczytać personalizacji. Nie zapisano zmian.";
    }
  }
  async function zapisz(zakonczona = false) {
    try {
      const zapis = await chrome.storage.local.get("asystentUstawienia");
      await chrome.storage.local.set({ asystentUstawienia: { ...zapis.asystentUstawienia,
        trybPanelu: element("tryb-panelu").value, trybInterfejsu: element("tryb-interfejsu").value,
        domyslneSzablonySemper: element("szablony").checked,
        ...(zakonczona ? { konfiguracjaZakonczona: true } : {})
      }, asystentLogoCRM: konfiguracjaLogo() });
      pokazKonfiguracjeLogo(konfiguracjaLogo());
      element("stan-logo").textContent = "Zapisano personalizację. Zmiana działa bez odświeżania CRM.";
      element("stan-konfiguracji").textContent = zakonczona ? "Konfiguracja zakończona. Wróć do CRM, odśwież stronę i otwórz panel." : "Zapisano wybór lokalnie. Wróć do CRM i odśwież stronę.";
    } catch { element("stan-konfiguracji").textContent = "Nie udało się zapisać ustawień. Konfiguracja nie została zakończona."; }
  }
  async function sprawdz() {
    const wynik = await chrome.runtime.sendMessage({ kanal: "asystent-konfiguracja", typ: "sprawdz" });
    polaczono = wynik?.polaczono === true;
    element("zakoncz").disabled = !polaczono;
    element("polaczenie").textContent = polaczono ? `Asystent odpowiada w CRM. Liczba kart: ${wynik.liczbaKart}. To sprawdzenie rozszerzenia, nie uprawnień konta ani zapisu na serwerze.` : "Brak połączenia. Otwórz CRM, zaloguj się i odśwież jego stronę. Następnie spróbuj ponownie.";
    // Ponownie stosujemy listę dozwolonych pól F3, bez wartości formularzy i adresów.
    raport = asystent.generujRaportSerwisowy({ ...wynik?.raport, wersjaRozszerzenia: wersja, polaczenie: polaczono ? "polaczono" : "rozlaczono" }, wynik?.raport?.zdarzenia || []);
    return raport;
  }
  async function kopiuj(nazwa, tekst) {
    try { await navigator.clipboard.writeText(tekst); element("status-pomocy").textContent = "Skopiowano: " + nazwa + ". Nic nie zostało wysłane."; }
    catch { element("status-pomocy").textContent = "Schowek niedostępny. Zaznacz tekst w podglądzie i użyj Ctrl+C. Wersja: " + wersja; }
  }
  function uniewaznijZgloszenie() {
    element("zgloszenie").value = "";
    element("kopiuj-zgloszenie").disabled = true;
  }
  for (const nazwa of ["opis-problemu", "kroki", "dolacz-opis"]) element(nazwa).addEventListener("input", uniewaznijZgloszenie);
  element("zapisz").addEventListener("click", () => { void zapisz(); });
  element("zakoncz").addEventListener("click", async () => {
    try { await sprawdz(); if (polaczono) await zapisz(true); }
    catch { element("stan-konfiguracji").textContent = "Nie można potwierdzić połączenia. Konfiguracja nie została zakończona."; }
  });
  element("otworz-crm").addEventListener("click", () => {
    void chrome.tabs.create({ url: "https://crm-semper.pl/cmr/wavepanel/" }).catch(() => { element("polaczenie").textContent = "Nie można otworzyć CRM. Otwórz jego adres ręcznie."; });
  });
  element("sprawdz").addEventListener("click", () => {
    void sprawdz().catch(() => { polaczono = false; element("zakoncz").disabled = true; element("polaczenie").textContent = "Sprawdzenie nie powiodło się. Otwórz ponownie Opcje rozszerzenia."; });
  });
  element("kopiuj-wersje").addEventListener("click", () => { void kopiuj("wersja", "Asystent CRM\nWersja: " + wersja); });
  element("przygotuj-raport").addEventListener("click", async () => {
    try { await sprawdz(); }
    catch { raport = asystent.generujRaportSerwisowy({ wersjaRozszerzenia: wersja, polaczenie: "rozlaczono" }); }
    element("raport").value = JSON.stringify(raport, null, 2);
    element("kopiuj-raport").disabled = false;
    uniewaznijZgloszenie();
  });
  element("kopiuj-raport").addEventListener("click", () => { void kopiuj("diagnostyka", element("raport").value); });
  element("kopiuj-kroki").addEventListener("click", () => { void kopiuj("instrukcja odtworzenia", element("kroki").value); });
  element("przygotuj-zgloszenie").addEventListener("click", () => {
    element("zgloszenie").value = ["Asystent CRM\nWersja: " + wersja,
      element("dolacz-opis").checked ? "Opis:\n" + element("opis-problemu").value + "\nKroki:\n" + element("kroki").value : "Opis i kroki pominięte — brak zaznaczonej zgody.",
      element("raport").value || "Diagnostyka nie została przygotowana."].join("\n\n");
    element("kopiuj-zgloszenie").disabled = false;
  });
  element("kopiuj-zgloszenie").addEventListener("click", () => { void kopiuj("zgłoszenie", element("zgloszenie").value); });
  void odczytaj();
})();
