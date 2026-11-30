(() => {
  "use strict";
  const asystent = globalThis.AsystentCRM;
  if (asystent.uruchomiony) return;
  asystent.uruchomiony = true;

  const gospodarz = document.createElement("aside");
  gospodarz.id = "asystent-crm-panel";
  const cien = gospodarz.attachShadow({ mode: "open" });
  cien.innerHTML = `
    <button class="uchwyt" id="rozwin" hidden aria-label="Rozwiń Asystenta CRM">ASYSTENT CRM ‹</button>
    <div class="panel" id="panel">
      <header>
        <button id="przelacz-motyw" type="button" class="dyskretny" hidden aria-label="Zmień motyw CRM" title="Zmień motyw CRM">☀️</button>
        <div class="pasek-gorny"><div class="tytul-panelu"><strong>Asystent CRM</strong></div><div class="regulacja-skali" role="group" aria-label="Skala interfejsu"><button id="skala-zmniejsz" type="button" aria-label="Zmniejsz skalę interfejsu" title="Zmniejsz skalę interfejsu">−</button><button id="skala-domyslna" type="button" aria-label="Przywróć skalę 100%" title="Przywróć skalę 100%">🔍 <span id="skala-wartosc">90%</span></button><button id="skala-zwieksz" type="button" aria-label="Zwiększ skalę interfejsu" title="Zwiększ skalę interfejsu">+</button></div><div class="akcje-naglowka"><button id="otworz-boczny-szybko" type="button" class="dyskretny panel-boczny-ikona" aria-label="Otwórz wysuwany panel boczny Chrome" title="Otwórz wysuwany panel boczny Chrome">◧</button><button id="otworz-ustawienia" type="button" class="dyskretny ustawienia-ikona" aria-label="Konfiguracja i zgłaszanie problemów" title="Konfiguracja i zgłaszanie problemów">⚙</button><button id="zwin" aria-label="Zwiń Asystenta CRM" title="Zwiń Asystenta CRM" class="dyskretny ikona-zwin"></button></div></div>
      </header>
      <div id="obszar-przewijania"><div class="tresc" id="tresc">
        <p id="wskazowka-konfiguracji" class="pomoc" hidden>Otwórz konfigurację, aby wybrać funkcje i sprawdzić połączenie. Panel boczny otworzysz ikoną rozszerzenia.</p>
        <p id="widok"></p>
        <div id="pusta-partia" hidden>
          <label for="liczba-pustych">Liczba pustych uczestników:</label>
          <input id="liczba-pustych" type="number" min="1" max="100" step="1" value="1">
          <button id="pusty-uczestnik" type="button" class="drugi ikona-dodaj">+ Dodaj</button>
        </div>
        <section id="opcje-pustego-uczestnika" hidden>
          <h2>Opcje pustego uczestnika</h2>
          <label for="pusty-status">Status</label><input id="pusty-status" value="Potwierdzony: O/D/H/F">
          <label for="pusty-email-zglaszajacego">E-mail os. zgłaszającej</label><input id="pusty-email-zglaszajacego" type="email" value="test@test.pl">
          <label for="pusty-email-faktury">E-mail do wysyłki faktury</label><input id="pusty-email-faktury" type="email" value="test@test.pl">
          <label for="pusty-usluga">Usługa</label><input id="pusty-usluga" value="usługa szkoleniowa">
          <button id="uzupelnij-opcje-pustego" type="button">Uzupełnij opcje pustego uczestnika</button>
          <p class="pomoc">Wartości dotyczą całego zgłoszenia. Sprawdź wybrane osoby przed zapisaniem w CRM.</p>
        </section>
        <p id="alert" role="status" aria-live="polite">Wskaż tabelę uczestników, aby rozpocząć.</p>
          <p id="postep-importu" role="status" aria-live="polite"></p><progress id="pasek-postepu" max="1" value="0" hidden aria-label="Postęp uzupełniania formularza"></progress><button id="anuluj-import" hidden class="niebezpieczny">Anuluj</button>
        <section>
          <h2>Uczestnicy</h2>
          <details id="ustawienia-uczestnikow"><summary>Tabela i kolumny CRM</summary>
          <p id="status-odczytu" role="status" aria-live="polite">WYKRYTO — oczekiwanie na analizę tabel.</p>
          <label for="tabela">Tabela uczestników CRM</label><select id="tabela"></select>
          <div id="kolumny" hidden>
            <label for="nazwa">Kolumna imienia i nazwiska lub imienia</label><select id="nazwa"></select>
            <label for="nazwisko">Osobna kolumna nazwiska (opcjonalnie)</label><select id="nazwisko"></select>
          </div>
          <button id="odczytaj" class="drugi">Odczytaj wybraną tabelę</button>
          <div id="lista-crm"></div>
          </details>
          <label for="faktyczna">Wklej listę uczestników</label>
          <textarea id="faktyczna" placeholder="Imię Nazwisko&#10;lub kolumny z Excela" spellcheck="false"></textarea>
          <details id="szczegoly-wklejenia" hidden><summary id="status-wklejenia" aria-live="polite"></summary><p id="opis-wklejenia" class="pomoc"></p><label for="oryginal-listy">Oryginalnie wklejony tekst</label><textarea id="oryginal-listy" readonly rows="3"></textarea><button id="cofnij-czyszczenie" type="button">Cofnij czyszczenie</button></details>
          <label for="kolejnosc">Kolejność danych</label><select id="kolejnosc"><option value="auto">Automatycznie — rozpoznaj kolejność</option><option value="imie-nazwisko">IMIĘ → NAZWISKO</option><option value="nazwisko-imie">NAZWISKO → IMIĘ</option></select>
          <button id="analizuj-liste" class="glowny ikona-szukaj">Analizuj</button>
          <button id="przygotuj-import" class="drugi ikona-dodaj">Dodaj uczestników hurtowo</button>
          <p id="oczekujacy-status" hidden></p><button id="kontynuuj-import" hidden>Kontynuuj</button><button id="usun-import" hidden class="niebezpieczny">Anuluj oczekujący import</button>
          <div id="akcje-uczestnikow" hidden>
          <button id="zamien-wszystkie" class="drugi">⇄ Zamień Imię/Nazwisko we wszystkich</button>
          <div id="podglad-importu"></div>
          <details id="ustawienia-dodawania-uczestnikow"><summary>Ustawienia dodawania uczestników</summary>
            <p>Domyślne dane nowych uczestników</p>
            <p class="pomoc">Wskaż sprawdzony przycisk CRM „Dodaj” dotyczący wybranej tabeli. Import obejmuje widoczne wiersze; sprawdź filtry i paginację.</p>
            <button id="odczytaj-dodaj" class="drugi">Odczytaj przyciski Dodaj</button>
            <label for="przycisk-dodaj">Potwierdzony przycisk CRM</label><select id="przycisk-dodaj"></select>
            <label for="domyslna-rola">Stan/rola</label><input type="text" id="domyslna-rola" value="pracownik">
            <label for="domyslny-telefon">Telefon</label><input type="text" id="domyslny-telefon" value="111111111">
            <label for="domyslny-telefon2">Telefon 2</label><input type="text" id="domyslny-telefon2" value="111111111">
            <label for="domyslny-email">E-mail zastępczy</label><input type="text" id="domyslny-email" value="test@test.pl">
          </details>
          <button id="dodaj-hurtowo" class="glowny ikona-dodaj">Dodaj uczestników</button><button id="dodaj-brakujacych" hidden class="glowny ikona-dodaj">Dodaj tylko brakujących</button><button id="ponow-import" hidden>Ponów import</button>
          <p class="pomoc">Porównanie obejmuje tylko wczytane, widoczne wiersze. Sprawdź filtry i paginację CRM. Imiona i nazwiska wieloczłonowe wpisz w jednym wierszu. E-mail może być w osobnej kolumnie.</p>
          <button id="porownaj" class="glowny ikona-szukaj">Porównaj z CRM</button><button id="wyczysc" class="dyskretny">Wyczyść wynik</button>
          <div id="wynik" aria-live="polite"></div>
          </div>
        </section>
        <details id="szkolenia-z-tabelki" hidden><summary>📅 Szkolenia i terminy</summary>
          <label for="szkolenia-zrodlo">Dodaj z tabelki</label>
          <textarea id="szkolenia-zrodlo" spellcheck="false" placeholder="Wklej 15 kolumn z Google Sheets lub tabelę Markdown"></textarea>
          <button id="szkolenia-analizuj" type="button" class="glowny">Analizuj</button>
          <button id="szkolenia-wyczysc" type="button" class="drugi">Wyczyść</button>
          <p class="pomoc">Podgląd lokalny. Dane robocze wygasają po 2 godzinach bezczynności.</p>
          <p id="szkolenia-status" role="status"></p>
          <div id="szkolenia-wynik"></div>
        </details>
        <details id="narzedzia-diagnostyczne"><summary>Połączenie i diagnostyka</summary>
          <p id="wersja-rozszerzenia" class="pomoc"></p>
          <details id="dokumenty"><summary>Diagnostyka i przypisanie druków CRM</summary>
            <p id="status-drukow" role="status" aria-live="polite">Przypisz sprawdzone akcje bieżącego widoku CRM poniżej.</p>
            <details id="sekcja-przypisania-drukow"><summary>Przypisanie istniejących akcji CRM</summary>
              <p class="pomoc">Wskaż wszystkie kontrolki rzeczywistego paska bezpośrednio pod tabelą uczestników. Po pełnym przypisaniu zastąpią je proxy wywołujące oryginały. GÓRA/DÓŁ przypisuj tylko po sprawdzeniu dokumentu. Bez pełnego rozpoznania pozostaje stary pasek.</p>
              <button id="odswiez-akcje" class="drugi">Odczytaj kontrolki strony</button><div id="przypisania-drukow"></div>
            </details>
          </details>
          <details id="sekcja-nawigacji"><summary>Nawigacja CRM</summary><div id="nawigacja"></div></details>
        <details id="importer"><summary>Zgłoszenie z wiadomości e-mail</summary>
          <p class="pomoc">Rozpoznawane są jawne pary „Pole: wartość”. Dla miasta, telefonu i e-maila podaj sekcję: Dane szkolenia, Dane osoby lub Dane firmy/faktury. Format historycznych maili wymaga weryfikacji.</p>
          <label for="wiadomosc">Treść zgłoszenia</label><textarea id="wiadomosc" spellcheck="false"></textarea>
          <button id="parsuj" class="glowny ikona-szukaj">Odczytaj dane</button><button id="usun-dane" class="niebezpieczny ikona-usun">Usuń dane robocze</button>
          <p class="pomoc">Rozpoznane dane wygasają po 2 godzinach i są usuwane w otwartym panelu lub przy kolejnym uruchomieniu. Surowa wiadomość i lista faktyczna pozostają tylko w pamięci tej strony.</p>
          <div id="dane"></div>
          <label for="zakres">Zakres uzupełnienia</label><select id="zakres"><option value="klient">Klient</option><option value="zgloszenie">Karta zgłoszenia</option></select>
          <button id="przygotuj" class="drugi">Przygotuj przypisanie pól</button>
          <div id="przypisania"></div><button id="wypelnij" hidden class="glowny">Uzupełnij wskazane pola</button>
        </details>
        <section id="sekcja-diagnostyki" hidden><h2>Diagnostyka CRM</h2>
          <p class="pomoc">Raport struktury bez wartości pól. Nieznane teksty i identyfikatory są redagowane. Raport jest migawką; po zmianach strony przeanalizuj widok ponownie.</p>
          <button id="analizuj">Analizuj bieżący widok</button><button id="kopiuj-raport" disabled class="drugi ikona-kopiuj">Kopiuj raport diagnostyczny</button>
          <p id="status-diagnostyki" role="status"></p>
          <label for="raport-diagnostyczny">Raport JSON (możesz zaznaczyć i skopiować ręcznie)</label><textarea id="raport-diagnostyczny" readonly></textarea>
        </section>
        <details id="historia-i-ustawienia"><summary>Historia i ustawienia</summary>
          <details id="szczegoly-serwisowe"><summary>Lokalny raport serwisowy</summary><button id="generuj-serwisowy" type="button">Przygotuj raport serwisowy</button><label for="raport-serwisowy">Podgląd raportu przed skopiowaniem</label><textarea id="raport-serwisowy" readonly></textarea><button id="kopiuj-serwisowy" type="button" disabled class="drugi ikona-kopiuj">Kopiuj raport po sprawdzeniu</button></details>
          <label for="tryb-interfejsu">Widoczność narzędzi</label><select id="tryb-interfejsu"><option value="standardowy">Standardowy</option><option value="zaawansowany">Zaawansowany</option></select>
          <label for="tryb-panelu">TRYB WYŚWIETLANIA</label>
          <select id="tryb-panelu"><option value="plywajacy">Panel pływający</option><option value="boczny">Panel boczny Chrome</option></select>
          <button id="otworz-boczny" class="drugi" type="button">Otwórz panel boczny Chrome</button>
          <label for="szablony-semper">Domyślne szablony Semper</label>
          <select id="szablony-semper"><option value="on">ON</option><option value="off">OFF</option></select>
          <label for="szkolenia-domyslny-typ">Domyślny typ szkolenia z tabelki</label>
          <input id="szkolenia-domyslny-typ" type="text" value="Zamknięte" disabled>
          <div id="narzedzia-techniczne"><label><input id="tryb-diagnostyczny" type="checkbox"> Tryb diagnostyczny</label>
          <label><input id="diagnostyka" type="checkbox"> Logowanie diagnostyczne</label></div>
          <p class="pomoc">Logi nie zawierają nazwisk ani treści wiadomości. Historia przechowuje tylko daty i liczby, maksymalnie 50 operacji.</p>
          <div id="historia"></div><button id="usun-historie" class="niebezpieczny ikona-usun">Wyczyść historię</button>
        </details>
        </details>
      </div></div>
    </div>`;
  const styl = document.createElement("style");
  cien.prepend(styl);
  const element = identyfikator => cien.getElementById(identyfikator);
  globalThis.AsystentMotywCRM?.podlaczPanel(gospodarz, element("przelacz-motyw"));
  asystent.uruchomDokumenty(cien);
  asystent.uruchomImportSzkolen?.(element, zapisz);
  let ustawienia = { zwiniety: false, diagnostyka: false, domyslneSzablonySemper: true };
  const dozwoloneSkale = [70, 80, 90, 100, 110, 120];
  let kolejkaZapisuSkali = Promise.resolve();
  function zapiszSkale(wartosc) {
    kolejkaZapisuSkali = kolejkaZapisuSkali.then(async () => {
      const zapis = await chrome.storage.local.get("asystentUstawienia");
      await chrome.storage.local.set({ asystentUstawienia: { ...zapis.asystentUstawienia, skalaPaneluPlywajacego: wartosc } });
    }).catch(() => komunikat("STORAGE_FAILED", "Skala interfejsu nie została zapisana."));
    return kolejkaZapisuSkali;
  }
  function ustawSkale(wartosc, zapiszZmiane = false) {
    const skala = dozwoloneSkale.includes(Number(wartosc)) ? Number(wartosc) : 90;
    ustawienia.skalaPaneluPlywajacego = skala;
    element("skala-wartosc").textContent = skala + "%";
    element("tresc").style.zoom = String(skala / 100);
    element("skala-zmniejsz").disabled = skala === 70;
    element("skala-zwieksz").disabled = skala === 120;
    if (zapiszZmiane) void zapiszSkale(skala);
  }
  element("skala-zmniejsz").addEventListener("click", () => ustawSkale(ustawienia.skalaPaneluPlywajacego - 10, true));
  element("skala-domyslna").addEventListener("click", () => ustawSkale(100, true));
  element("skala-zwieksz").addEventListener("click", () => ustawSkale(ustawienia.skalaPaneluPlywajacego + 10, true));
  ustawSkale(90);
  element("wersja-rozszerzenia").textContent = "Wersja: " + (chrome.runtime?.getManifest?.().version || "nieznana");
  element("otworz-ustawienia").addEventListener("click", () => {
    void chrome.runtime?.sendMessage?.({ kanal: "asystent-panel", typ: "ustawienia" })?.catch(() => komunikat("COMMAND_REJECTED", "Otwórz Opcje na karcie rozszerzenia w Chrome."));
  });
  function ustawInterfejs() {
    const zaawansowany = ustawienia.trybInterfejsu === "zaawansowany";
    element("tryb-interfejsu").value = zaawansowany ? "zaawansowany" : "standardowy";
    for (const nazwa of ["dokumenty", "szczegoly-serwisowe", "narzedzia-techniczne"]) element(nazwa).hidden = !zaawansowany;
    ustawDiagnostyke();
  }
  element("tryb-interfejsu").addEventListener("change", () => {
    ustawienia.trybInterfejsu = element("tryb-interfejsu").value;
    ustawInterfejs();
    void zapisz("asystentUstawienia", ustawienia);
  });
  let ostatniePolaczenie = 0;
  function ustawTrybPanelu(tryb) {
    const zmiana = ustawienia.trybPanelu !== tryb;
    ustawienia.trybPanelu = tryb;
    if (element("tryb-panelu").value !== tryb) element("tryb-panelu").value = tryb;
    gospodarz.classList.toggle("boczny", tryb === "boczny");
    if (zmiana && tryb === "plywajacy") requestAnimationFrame(skorygujPozycje);
    if (zmiana) void zapisz("asystentUstawienia", ustawienia);
  }
  function otworzPanelBoczny() {
    if (!chrome.runtime?.sendMessage) { element("tryb-panelu").value = "plywajacy"; komunikat("PANEL_OPEN_FAILED", "Panel boczny wymaga Chrome 116+ i przeładowanego rozszerzenia."); return; }
    // Wiadomość jest wysyłana bez await przed otwarciem, w obsłudze gestu użytkownika.
    void chrome.runtime.sendMessage({ kanal: "asystent-panel", typ: "otworz" }).then(wynik => {
      if (!wynik?.otwarto) throw new Error();
      // Panel pływający znika dopiero po połączeniu drugiego widoku z kontrolerem.
    }).catch(() => {
      ustawTrybPanelu("plywajacy");
      komunikat("PANEL_OPEN_FAILED", "Nie udało się otworzyć panelu bocznego. Panel pływający pozostaje dostępny.");
    });
  }
  element("otworz-boczny").addEventListener("click", otworzPanelBoczny);
  element("otworz-boczny-szybko").addEventListener("click", otworzPanelBoczny);
  element("tryb-panelu").addEventListener("change", () => {
    if (element("tryb-panelu").value === "boczny") otworzPanelBoczny();
    else ustawTrybPanelu("plywajacy");
  });
  function przekazSzablonySemper() {
    element("szablony-semper").value = ustawienia.domyslneSzablonySemper ? "on" : "off";
    document.dispatchEvent(new CustomEvent("asystent-crm-szablony-semper", { detail: ustawienia.domyslneSzablonySemper }));
  }
  element("szablony-semper").addEventListener("change", () => {
    ustawienia.domyslneSzablonySemper = element("szablony-semper").value === "on";
    przekazSzablonySemper();
    void zapisz("asystentUstawienia", ustawienia);
  });
  let przeciagniecie = null;
  let zmianaRozmiaru = null;
  let pominKlikniecie = false;
  const naglowek = cien.querySelector("header");

  function ustawPozycje(x, y) {
    const rozmiar = gospodarz.getBoundingClientRect();
    const margines = 10;
    const pozycja = {
      x: Math.max(margines, Math.min(x, window.innerWidth - rozmiar.width - margines)),
      y: Math.max(margines, Math.min(y, window.innerHeight - rozmiar.height - margines))
    };
    gospodarz.style.setProperty("--pozycja-x", pozycja.x + "px");
    gospodarz.style.setProperty("--pozycja-y", pozycja.y + "px");
    return pozycja;
  }
  function skorygujPozycje() {
    if (!gospodarz.isConnected || gospodarz.classList.contains("boczny")) return;
    const preferowany = ustawienia.rozmiarPanelu;
    gospodarz.style.setProperty("--szerokosc-panelu", Math.min(Math.max(320, preferowany?.szerokosc ?? 370), Math.max(1, window.innerWidth - 20)) + "px");
    gospodarz.style.setProperty("--wysokosc-panelu", Math.min(Math.max(300, preferowany?.wysokosc ?? 680), Math.max(1, window.innerHeight - (ustawienia.pozycjaPanelu ? 20 : 24))) + "px");
    if (ustawienia.pozycjaPanelu) {
      ustawienia.pozycjaPanelu = ustawPozycje(ustawienia.pozycjaPanelu.x, ustawienia.pozycjaPanelu.y);
    }
  }
  for (const uchwyt of [naglowek, element("rozwin")]) {
    uchwyt.addEventListener("pointerdown", zdarzenie => {
      if (!zdarzenie.isPrimary || zdarzenie.button !== 0 || przeciagniecie || zmianaRozmiaru) return;
      if (zdarzenie.target !== uchwyt && zdarzenie.target.closest('button, input, select, textarea, a, label, [role="button"], [contenteditable], [data-interaktywny]')) return;
      pominKlikniecie = false;
      const rozmiar = gospodarz.getBoundingClientRect();
      przeciagniecie = { identyfikator: zdarzenie.pointerId, x: zdarzenie.clientX, y: zdarzenie.clientY, lewo: rozmiar.left, gora: rozmiar.top, aktywne: false };
      uchwyt.setPointerCapture?.(zdarzenie.pointerId);
    });
    uchwyt.addEventListener("click", zdarzenie => {
      if (!pominKlikniecie || zdarzenie.detail === 0) return;
      pominKlikniecie = false;
      zdarzenie.preventDefault();
      zdarzenie.stopImmediatePropagation();
    }, true);
  }
  window.addEventListener("pointermove", zdarzenie => {
    if (!przeciagniecie || zdarzenie.pointerId !== przeciagniecie.identyfikator) return;
    const przesuniecieX = zdarzenie.clientX - przeciagniecie.x;
    const przesuniecieY = zdarzenie.clientY - przeciagniecie.y;
    if (!przeciagniecie.aktywne && Math.hypot(przesuniecieX, przesuniecieY) < 5) return;
    przeciagniecie.aktywne = true;
    gospodarz.classList.add("ustawiony", "przesuwany");
    zdarzenie.preventDefault();
    ustawienia.pozycjaPanelu = ustawPozycje(przeciagniecie.lewo + przesuniecieX, przeciagniecie.gora + przesuniecieY);
  }, { passive: false });
  function zakonczPrzesuwanie(zdarzenie) {
    if (!przeciagniecie || zdarzenie.pointerId !== przeciagniecie.identyfikator) return;
    pominKlikniecie = przeciagniecie.aktywne;
    if (przeciagniecie.aktywne) void zapisz("asystentUstawienia", ustawienia);
    przeciagniecie = null;
    gospodarz.classList.remove("przesuwany");
  }
  window.addEventListener("pointerup", zakonczPrzesuwanie);
  window.addEventListener("pointercancel", zakonczPrzesuwanie);
  for (const uchwyt of [naglowek, element("rozwin")]) uchwyt.addEventListener("lostpointercapture", zakonczPrzesuwanie);
  for (const kierunek of ["N", "S", "E", "W", "NE", "NW", "SE", "SW"]) {
    const uchwyt = document.createElement("div");
    uchwyt.className = "rozmiar";
    uchwyt.dataset.kierunek = kierunek;
    uchwyt.setAttribute("aria-hidden", "true");
    gospodarz.shadowRoot.append(uchwyt);
    uchwyt.addEventListener("pointerdown", zdarzenie => {
      if (!zdarzenie.isPrimary || zdarzenie.button !== 0 || ustawienia.zwiniety || przeciagniecie || zmianaRozmiaru) return;
      zdarzenie.preventDefault();
      zdarzenie.stopPropagation();
      const obszar = gospodarz.getBoundingClientRect();
      zmianaRozmiaru = { identyfikator: zdarzenie.pointerId, kierunek, x: zdarzenie.clientX, y: zdarzenie.clientY,
        lewo: obszar.left, gora: obszar.top, prawo: obszar.right, dol: obszar.bottom, aktywna: false };
      uchwyt.setPointerCapture(zdarzenie.pointerId);
    });
    uchwyt.addEventListener("lostpointercapture", zakonczZmianeRozmiaru);
  }
  window.addEventListener("pointermove", zdarzenie => {
    if (!zmianaRozmiaru || zdarzenie.pointerId !== zmianaRozmiaru.identyfikator) return;
    zdarzenie.preventDefault();
    const poczatek = zmianaRozmiaru;
    const roznicaX = zdarzenie.clientX - poczatek.x;
    const roznicaY = zdarzenie.clientY - poczatek.y;
    if (!roznicaX && !roznicaY) return;
    const minimumX = Math.min(320, Math.max(1, window.innerWidth - 20));
    const minimumY = Math.min(300, Math.max(1, window.innerHeight - 20));
    const ogranicz = (wartosc, minimum, maksimum) => Math.max(minimum, Math.min(wartosc, maksimum));
    let { lewo, gora, prawo, dol } = poczatek;
    if (poczatek.kierunek.includes("W")) lewo = ogranicz(lewo + roznicaX, 10, prawo - minimumX);
    if (poczatek.kierunek.includes("E")) prawo = ogranicz(prawo + roznicaX, lewo + minimumX, window.innerWidth - 10);
    if (poczatek.kierunek.includes("N")) gora = ogranicz(gora + roznicaY, 10, dol - minimumY);
    if (poczatek.kierunek.includes("S")) dol = ogranicz(dol + roznicaY, gora + minimumY, window.innerHeight - 10);
    poczatek.aktywna = true;
    gospodarz.classList.add("ustawiony", "skalowany");
    // Preferencję aktualizujemy tylko podczas ręcznej zmiany, nigdy przy zwijaniu lub zmianie viewportu.
    ustawienia.rozmiarPanelu = { szerokosc: prawo - lewo, wysokosc: dol - gora };
    gospodarz.style.setProperty("--szerokosc-panelu", prawo - lewo + "px");
    gospodarz.style.setProperty("--wysokosc-panelu", dol - gora + "px");
    ustawienia.pozycjaPanelu = ustawPozycje(lewo, gora);
  }, { passive: false });
  function zakonczZmianeRozmiaru(zdarzenie) {
    if (!zmianaRozmiaru || zdarzenie.pointerId !== zmianaRozmiaru.identyfikator) return;
    if (zmianaRozmiaru.aktywna) void zapisz("asystentUstawienia", ustawienia);
    zmianaRozmiaru = null;
    gospodarz.classList.remove("skalowany");
  }
  window.addEventListener("pointerup", zakonczZmianeRozmiaru);
  window.addEventListener("pointercancel", zakonczZmianeRozmiaru);
  window.addEventListener("resize", skorygujPozycje);
  const stanObserwatora = { aktywny: false, liczbaPartii: 0 };
  let historia = [];
  let tabele = [];
  let wybranaTabela = null;
  let sygnaturaReczna = null;
  let wyborListyAutomatyczny = false;
  let tabelaAutomatyczna = null;
  let podpisKolumn = "";
  let daneZgloszenia = {};
  let przypisania = [];
  let podpisWyniku = "";
  let podpisListyCRM = "";
  let ostatniAdres = location.href;
  let ostatniWidok = "";
  let terminOdswiezenia;
  let terminDanych;
  let porownanieAktywne = false;
  const klasy = ["asystent-crm-zgodny", "asystent-crm-weryfikacja", "asystent-crm-brak"];
  const ostatnieLogi = new Map();
  const rejestrStatusow = asystent.utworzRejestrStatusow();
  let podsumowanieImportu = asystent.podsumujOcenyImportu([]);
  let stanImportu = { stan: "bezczynny", wykonane: 0, razem: 0 };
  let ostatniaOperacja = null;
  function statusOperacji(kod, dane = {}, cel = "alert") {
    const status = rejestrStatusow.dodaj(asystent.utworzStatus(kod, dane), cel);
    const pelnyKomunikat = [status.komunikat, status.szczegoly, status.dzialanie].filter(Boolean).join(" ");
    if (cel === "alert" && status.typ === "SUCCESS" && !dane.pelnySukces) {
      status.komunikat = "✓ " + status.tytul;
      status.szczegoly = "";
      status.dzialanie = "";
    }
    if (status.kontekst.operacja && !["diagnostyka", "polaczenie", "pamiec"].includes(status.kontekst.operacja)) ostatniaOperacja = { kod: status.kod, typ: status.typ, czas: status.czas, kontekst: { ...status.kontekst } };
    if (element(cel)) {
      asystent.pokazStatus(element(cel), status);
      if (cel === "alert" && status.typ === "SUCCESS") element(cel).title = [status.tytul, pelnyKomunikat].filter(Boolean).join(". ");
    }
    if (cel === "postep-importu") {
      const postep = asystent.modelPostepu({ ...stanImportu, ...dane.kontekst });
      const pasek = element("pasek-postepu");
      pasek.hidden = postep.razem === 0;
      pasek.max = Math.max(1, postep.razem);
      if (kod === "IMPORT_ROWS_PROGRESS") pasek.removeAttribute("value");
      else pasek.value = postep.wykonane;
      pasek.setAttribute("aria-label", kod === "IMPORT_ROWS_PROGRESS" ? "Przygotowywanie wierszy formularza" : `Uzupełniono ${postep.wykonane} z ${postep.razem} pozycji. Zapis CRM niepotwierdzony.`);
    }
    return status;
  }
  function pobierzStanTechniczny() {
    const formularz = asystent.formularzDodajWielu();
    const zdarzenia = rejestrStatusow.odczytaj();
    const raport = asystent.generujRaportSerwisowy({
      wersjaRozszerzenia: chrome.runtime?.getManifest?.().version,
      kalendarz: globalThis.AsystentMostKalendarza?.stan,
      trybPanelu: ustawienia.trybPanelu, polaczenie: ustawienia.trybPanelu === "boczny" ? Date.now() - ostatniePolaczenie < 6000 ? "polaczono" : "rozlaczono" : "lokalne",
      widok: formularz ? "dodaj-wielu" : wybranaTabela ? "lista-uczestnikow" : document.querySelector("form") ? "formularz" : "nierozpoznany",
      formularz: formularz ? "dodaj-wielu" : document.querySelector("form") ? "inny" : "brak",
      adapter: formularz ? "gotowy" : wybranaTabela ? "wymaga-przypisania" : "brak", obserwator: stanObserwatora,
      import: importTrwa ? { ...stanImportu, stan: "trwa" } : oczekujacyImport && stanImportu.stan === "bezczynny" ? { stan: "oczekujacy", wykonane: 0, razem: oczekujacyImport.osoby.length } : stanImportu, ostatniaOperacja,
      niezgodnosci: [...(!wybranaTabela ? ["CRM_TABLE_NOT_FOUND"] : []), ...(wznowienie ? ["IMPORT_FAILED"] : []), ...(podsumowanieImportu.wymagajacy || podsumowanieImportu.blokadaLimitu ? ["PARTICIPANTS_REVIEW_REQUIRED"] : [])]
    }, zdarzenia);
    if (asystent.kontrolerPanelu) raport.synchronizacjaSekcji = { ...asystent.kontrolerPanelu.synchronizacjaSekcji };
    return raport;
  }
  asystent.statusOperacji = statusOperacji;
  asystent.pobierzStanTechniczny = pobierzStanTechniczny;
  element("generuj-serwisowy").addEventListener("click", () => {
    try {
      element("raport-serwisowy").value = JSON.stringify(pobierzStanTechniczny(), null, 2);
      element("kopiuj-serwisowy").disabled = false;
      statusOperacji("DIAGNOSTICS_READY", { kontekst: { operacja: "diagnostyka" } });
    } catch { statusOperacji("DIAGNOSTICS_FAILED"); }
  });
  element("kopiuj-serwisowy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(element("raport-serwisowy").value); statusOperacji("REPORT_COPIED"); }
    catch { statusOperacji("CLIPBOARD_FAILED"); }
  });

  function loguj(zdarzenie, szczegoly = {}, poziom = "DEBUG") {
    if (ustawienia.trybInterfejsu !== "zaawansowany" || !ustawienia.diagnostyka) return;
    const klucz = poziom + zdarzenie;
    if (Date.now() - (ostatnieLogi.get(klucz) ?? 0) < 2000) return;
    ostatnieLogi.set(klucz, Date.now());
    const metoda = { DEBUG: "debug", INFO: "info", WARN: "warn", ERROR: "error" }[poziom] || "debug";
    console[metoda]("[Asystent CRM][" + poziom + "]", zdarzenie, szczegoly);
  }
  function ustawDiagnostyke() {
    element("sekcja-diagnostyki").hidden = ustawienia.trybInterfejsu !== "zaawansowany" || !ustawienia.trybDiagnostyczny;
    element("tryb-diagnostyczny").checked = ustawienia.trybDiagnostyczny === true;
    element("raport-diagnostyczny").value = "";
    element("kopiuj-raport").disabled = true;
    statusOperacji("DIAGNOSTICS_IDLE", {}, "status-diagnostyki");
  }
  element("tryb-diagnostyczny").addEventListener("change", () => {
    ustawienia.trybDiagnostyczny = element("tryb-diagnostyczny").checked;
    ustawDiagnostyke();
    void zapisz("asystentUstawienia", ustawienia);
  });
  element("analizuj").addEventListener("click", () => {
    if (!ustawienia.trybDiagnostyczny) return;
    try {
      const raport = asystent.generujRaport(document, location.href, stanObserwatora, pobierzStanTechniczny());
      element("raport-diagnostyczny").value = JSON.stringify(raport, null, 2);
      element("kopiuj-raport").disabled = false;
      statusOperacji("DIAGNOSTICS_READY", { szczegoly: `Tabele: ${raport.liczbaTabel} · Formularze: ${raport.formularze.length} · MutationObserver: ${raport.obserwator.aktywny ? "aktywny" : "nieaktywny"}.`, kontekst: { operacja: "diagnostyka" } }, "status-diagnostyki");
      loguj("Wygenerowano raport", { tabele: raport.liczbaTabel }, "INFO");
    } catch {
      element("raport-diagnostyczny").value = "";
      element("kopiuj-raport").disabled = true;
      statusOperacji("DIAGNOSTICS_FAILED", {}, "status-diagnostyki");
      loguj("Błąd generatora raportu", {}, "ERROR");
    }
  });
  element("kopiuj-raport").addEventListener("click", async () => {
    if (!ustawienia.trybDiagnostyczny || !element("raport-diagnostyczny").value) return;
    try {
      await navigator.clipboard.writeText(element("raport-diagnostyczny").value);
      statusOperacji("REPORT_COPIED", {}, "status-diagnostyki");
    } catch {
      element("raport-diagnostyczny").focus(); element("raport-diagnostyczny").select();
      statusOperacji("CLIPBOARD_FAILED", {}, "status-diagnostyki");
      loguj("Schowek niedostępny", {}, "WARN");
    }
  });
  function komunikat(kod, tekst, kontekst = {}) {
    return statusOperacji(kod, { komunikat: tekst, kontekst });
  }
  async function zapisz(klucz, wartosc) {
    try { await chrome.storage.local.set({ [klucz]: wartosc }); }
    catch { komunikat("STORAGE_FAILED", "Nie udało się zapisać danych lokalnych. Sprawdź stan rozszerzenia."); }
  }
  function dodajTekst(rodzic, znacznik, tekst, klasa = "") {
    const nowy = document.createElement(znacznik);
    nowy.textContent = tekst;
    nowy.className = klasa;
    rodzic.append(nowy);
    return nowy;
  }
  function dodajOpcje(lista, wartosc, opis) {
    const opcja = document.createElement("option");
    opcja.value = String(wartosc);
    opcja.textContent = opis;
    lista.append(opcja);
  }
  function ustawZwiniecie(zwiniety) {
    ustawienia.zwiniety = zwiniety;
    element("panel").inert = zwiniety;
    element("panel").setAttribute("aria-hidden", String(zwiniety));
    element("rozwin").hidden = !zwiniety;
    gospodarz.classList.toggle("zwiniety", zwiniety);
    skorygujPozycje();
  }
  function wyczyscWynik() {
    document.querySelectorAll(klasy.map(klasa => `.${klasa}`).join(",")).forEach(wiersz => wiersz.classList.remove(...klasy));
    element("wynik").replaceChildren();
    podpisWyniku = "";
    porownanieAktywne = false;
    element("dodaj-brakujacych").hidden = true;
  }
  function uniewaznijPrzypisania() {
    przypisania = [];
    element("przypisania").replaceChildren();
    element("wypelnij").hidden = true;
  }
  function odswiezTabele() {
    tabele = asystent.znajdzTabele();
    const lista = element("tabela");
    const propozycje = [["", tabele.length ? "Wybierz tabelę z listą uczestników" : "Nie znaleziono widocznej tabeli"],
      ...tabele.map((opis, indeks) => [String(indeks), `Tabela ${indeks + 1} · ${opis.wiersze.length} wierszy · ${opis.kolumny.join(" / ").slice(0, 110)}`])];
    if (lista.length !== propozycje.length || propozycje.some(([wartosc, tekst], indeks) =>
        lista.options[indeks].value !== wartosc || lista.options[indeks].textContent !== tekst)) {
      lista.replaceChildren();
      for (const [wartosc, tekst] of propozycje) dodajOpcje(lista, wartosc, tekst);
    }
    let indeks = tabele.findIndex(opis => opis.tabela === wybranaTabela);
    if (indeks < 0 && sygnaturaReczna) {
      const zgodne = tabele.filter(opis => opis.sygnatura === sygnaturaReczna);
      if (zgodne.length === 1) { wybranaTabela = zgodne[0].tabela; indeks = tabele.indexOf(zgodne[0]); }
    }
    if (indeks >= 0 && JSON.stringify(tabele[indeks].kolumny) === podpisKolumn) lista.value = String(indeks);
    else {
      lista.value = "";
      if (wybranaTabela) komunikat("CRM_TABLE_CHANGED", "Tabela lub jej kolumny zmieniły się. Wskaż je ponownie.");
      wybranaTabela = null;
      element("kolumny").hidden = true;
      element("lista-crm").replaceChildren();
    }
  }
  function wybierzTabele(zdarzenie) {
    tabelaAutomatyczna = null;
    wyczyscWynik();
    element("lista-crm").replaceChildren();
    const opis = tabele[Number(element("tabela").value)];
    if (element("tabela").value === "" || !opis) { wybranaTabela = null; sygnaturaReczna = null; wyborListyAutomatyczny = false; element("kolumny").hidden = true; odswiezOdczyt(); return; }
    wybranaTabela = opis.tabela;
    if (zdarzenie) { sygnaturaReczna = opis.sygnatura; wyborListyAutomatyczny = false; }
    podpisKolumn = JSON.stringify(opis.kolumny);
    element("kolumny").hidden = false;
    element("nazwa").replaceChildren();
    element("nazwisko").replaceChildren();
    dodajOpcje(element("nazwa"), "", "Wybierz kolumnę");
    dodajOpcje(element("nazwisko"), -1, "Imię i nazwisko są w jednej kolumnie");
    opis.kolumny.forEach((nazwa, indeks) => {
      dodajOpcje(element("nazwa"), indeks, `${indeks + 1}. ${nazwa}`);
      dodajOpcje(element("nazwisko"), indeks, `${indeks + 1}. ${nazwa}`);
    });
    const znajdzKolumne = nazwa => {
      const pasujace = opis.kolumny.map((tekst, indeks) => ({ tekst: asystent.normalizujNaglowek(tekst), indeks })).filter(kolumna => kolumna.tekst === nazwa);
      return pasujace.length === 1 ? pasujace[0].indeks : -1;
    };
    const pelna = znajdzKolumne("imię i nazwisko");
    const imie = znajdzKolumne("imię");
    const nazwisko = znajdzKolumne("nazwisko");
    if (pelna >= 0) element("nazwa").value = String(pelna);
    else if (imie >= 0 && nazwisko >= 0) {
      element("nazwa").value = String(imie);
      element("nazwisko").value = String(nazwisko);
    }
    if (zdarzenie) odswiezOdczyt();
  }
  function odswiezOdczyt() {
    const status = element("status-odczytu");
    if (!wybranaTabela) {
      const kandydaci = tabele.filter(opis => opis.uczestnicy);
      status.textContent = kandydaci.length > 1 ? "WYMAGA WYBORU — wykryto kilka potencjalnych tabel uczestników." : "WYMAGA WYBORU — wskaż tabelę uczestników.";
      return;
    }
    status.textContent = "WYKRYTO — znaleziono tabelę uczestników.";
    if (element("nazwa").value === "") { status.textContent = "WYMAGA MAPOWANIA — wskaż jednoznaczne kolumny imienia i nazwiska."; return; }
    try {
      const opis = asystent.znajdzTabele().find(opis => opis.tabela === wybranaTabela);
      if (!opis || JSON.stringify(opis.kolumny) !== podpisKolumn) {
        element("lista-crm").replaceChildren();
        status.textContent = "WYMAGA MAPOWANIA — zmieniła się struktura wybranej tabeli. Wskaż tabelę i kolumny ponownie.";
        return;
      }
      const imie = Number(element("nazwa").value);
      const nazwisko = Number(element("nazwisko").value);
      const osoby = asystent.odczytajUczestnikow(opis, imie, nazwisko, true);
      if (!element("lista-crm").childElementCount || podpisUczestnikow(osoby) !== podpisListyCRM) pokazListeCRM(osoby);
      status.textContent = `ODCZYTANO — ✓ Wykryto tabelę uczestników. Odczytano: ${osoby.length} uczestników. Imię: kolumna ${imie + 1}.${nazwisko >= 0 ? ` Nazwisko: kolumna ${nazwisko + 1}.` : " Imię i nazwisko w jednej kolumnie."}`;
    } catch (blad) {
      element("lista-crm").replaceChildren();
      status.textContent = `${blad.wymagaMapowania ? "WYMAGA MAPOWANIA" : "BŁĄD ODCZYTU"} — ${blad.message}`;
    }
  }
  function pobierzUczestnikow() {
    const opis = asystent.znajdzTabele().find(opis => opis.tabela === wybranaTabela);
    if (!opis || element("nazwa").value === "") throw new Error("Wskaż tabelę uczestników i kolumnę z nazwą osoby.");
    const nazwa = Number(element("nazwa").value);
    const nazwisko = Number(element("nazwisko").value);
    if (nazwa === nazwisko) throw new Error("Imię i nazwisko muszą wskazywać różne kolumny.");
    return asystent.odczytajUczestnikow(opis, nazwa, nazwisko);
  }
  let osobyImportu = [];
  const numeryRekordow = new WeakMap();
  let kolejnyRekord = 0;
  let bledyImportu = [];
  let przyciskiImportu = [];
  let przyciskAutomatyczny = null;
  let importTrwa = false;
  let importAnulowany = false;
  let tekstImportu = "";
  let trybImportu = "";
  let ostatnieWklejenie = null;
  function pobierzAnalizeListy() {
    return ostatnieWklejenie?.aktualna === element("faktyczna").value && ostatnieWklejenie.wynikCalosci
      ? ostatnieWklejenie.wynikCalosci : asystent.parsujListe(element("faktyczna").value);
  }
  asystent.wklejListeUczestnikow = (tekst, html = "") => {
    const pole = element("faktyczna");
    if (pole.disabled || importTrwa) return;
    const wynik = asystent.przygotujWklejenieListy(pole.value, pole.selectionStart, pole.selectionEnd, tekst, html, element("kolejnosc").value);
    if (!tekst && !html) return;
    pole.value = wynik.wartosc;
    pole.setSelectionRange(wynik.kursor, wynik.kursor);
    pole.dispatchEvent(new Event("input", { bubbles: true }));
    ostatnieWklejenie = { ...wynik, aktualna: wynik.wartosc };
    const opis = wynik.wynik.normalizacja;
    element("szczegoly-wklejenia").hidden = false;
    element("szczegoly-wklejenia").open = false;
    element("status-wklejenia").textContent = wynik.oczyszczona ? `✓ Uporządkowano listę · ${opis.rekordyZrodlowe} rekordów` : "! Sprawdź wklejoną listę — zachowano tekst";
    const osoby = asystent.rozwiazListe(wynik.wynik.osoby, element("kolejnosc").value);
    const kierunki = new Set(osoby.filter(osoba => osoba.kolejnoscPotwierdzona).map(osoba => osoba.orientacja));
    const kolejnosc = osoby.some(osoba => !osoba.kolejnoscPotwierdzona) ? "wymaga sprawdzenia" : kierunki.size !== 1 ? "różna w poszczególnych rekordach" : kierunki.has("LAST_FIRST") ? "Nazwisko → Imię" : "Imię → Nazwisko";
    element("opis-wklejenia").textContent = `Źródło: ${opis.zrodlo} · Pozycje źródłowe: ${opis.rekordyZrodlowe} · Usunięte numery LP: ${opis.usunieteNumery} · Puste wiersze: ${opis.pusteWiersze} · Nagłówki: ${opis.naglowki} · Kolejność: ${kolejnosc}. ${opis.ostrzezenia.join(" ")} Uruchom Analizuj i sprawdź podgląd.`;
    element("oryginal-listy").value = wynik.oryginal;
    element("cofnij-czyszczenie").disabled = !wynik.oczyszczona;
  };
  element("faktyczna").addEventListener("paste", zdarzenie => {
    if (!zdarzenie.clipboardData || element("faktyczna").disabled) return;
    const tekst = zdarzenie.clipboardData.getData("text/plain");
    const html = zdarzenie.clipboardData.getData("text/html");
    if (!tekst && !html) return;
    zdarzenie.preventDefault();
    asystent.wklejListeUczestnikow(tekst, html);
  });
  element("cofnij-czyszczenie").addEventListener("click", () => {
    if (importTrwa || !ostatnieWklejenie || ostatnieWklejenie.aktualna !== element("faktyczna").value) return;
    const zapis = ostatnieWklejenie;
    element("faktyczna").value = zapis.oryginal;
    element("faktyczna").dispatchEvent(new Event("input", { bubbles: true }));
    ostatnieWklejenie = { ...zapis, aktualna: zapis.oryginal };
    element("faktyczna").focus();
    element("faktyczna").setSelectionRange(zapis.kursorOryginalu, zapis.kursorOryginalu);
    element("szczegoly-wklejenia").hidden = false;
    element("status-wklejenia").textContent = "Przywrócono oryginalny tekst";
    element("cofnij-czyszczenie").disabled = true;
  });
  const wprowadzone = new WeakMap();
  let wznowienie = null;
  let oczekujacyImport = null;
  let zegarImportu;

  function pokazOczekujacyImport() {
    const dostepny = oczekujacyImport && Date.now() - oczekujacyImport.czas < 2 * 60 * 60 * 1000;
    for (const nazwa of ["oczekujacy-status", "kontynuuj-import", "usun-import"]) element(nazwa).hidden = !dostepny;
    if (dostepny) statusOperacji("IMPORT_PENDING", { komunikat: `Masz oczekujący import ${oczekujacyImport.osoby.length} uczestników. Kontekst szkolenia niepotwierdzony.`, kontekst: { operacja: "import", liczba: oczekujacyImport.osoby.length } }, "oczekujacy-status");
  }
  async function usunOczekujacyImport() {
    oczekujacyImport = null; clearTimeout(zegarImportu); pokazOczekujacyImport();
    await chrome.storage.local.remove("asystentOczekujacyImport");
  }
  async function zachowajImport() {
    oczekujacyImport = { osoby: osobyImportu, czas: Date.now(), widok: location.pathname, tryb: "hurtowy", kolejnosc: trybImportu };
    await zapisz("asystentOczekujacyImport", oczekujacyImport);
    clearTimeout(zegarImportu); zegarImportu = setTimeout(() => { void usunOczekujacyImport(); }, 2 * 60 * 60 * 1000);
    pokazOczekujacyImport();
    stanImportu = { stan: "oczekujacy", wykonane: 0, razem: osobyImportu.length };
    statusOperacji("IMPORT_PENDING", { kontekst: { operacja: "import", liczba: osobyImportu.length } }, "postep-importu");
  }

  function kontekstImportu() {
    const opis = asystent.znajdzTabele().find(opis => opis.tabela === wybranaTabela);
    const imie = Number(element("nazwa").value);
    const nazwisko = Number(element("nazwisko").value);
    if (!opis || element("nazwa").value === "" || nazwisko < 0 || imie === nazwisko) throw new Error("Import wymaga wybranej tabeli i osobnych kolumn Imię oraz Nazwisko.");
    if (opis.wiersze.some(wiersz => [...wiersz.cells].some(komorka => komorka.colSpan !== 1 || komorka.rowSpan !== 1))) throw new Error("Import do wierszy ze scalonymi komórkami wymaga osobnej weryfikacji formularza. Odczyt pozostaje dostępny.");
    return { opis, imie, nazwisko, osoby: asystent.odczytajUczestnikow(opis, imie, nazwisko, true) };
  }

  let odswiezenieUczestnikow;
  function odswiezPoZmianieUczestnika(dzialanie, opoznij = false) {
    clearTimeout(odswiezenieUczestnikow);
    dzialanie();
    wyczyscWynik();
    const odswiez = () => {
      const aktywne = cien.activeElement;
      const etykieta = aktywne?.classList.contains("edycja-uczestnika") ? aktywne.getAttribute("aria-label") : null;
      const wartosc = etykieta && opoznij ? aktywne.value : null;
      const poczatek = etykieta ? aktywne.selectionStart : null;
      const koniec = etykieta ? aktywne.selectionEnd : null;
      pokazPodgladImportu();
      if (etykieta) {
        const pole = [...element("podglad-importu").querySelectorAll("input.edycja-uczestnika")].find(pole => pole.getAttribute("aria-label") === etykieta);
        if (pole && wartosc !== null) pole.value = wartosc;
        pole?.focus();
        pole?.setSelectionRange(poczatek, koniec);
      }
    };
    // Pozwalamy zakończyć kliknięcie pola lub przycisku po zatwierdzeniu przez blur.
    if (opoznij) odswiezenieUczestnikow = setTimeout(odswiez, 0);
    else odswiez();
  }

  function pokazPodgladImportu() {
    const pojemnik = element("podglad-importu");
    const stanySekcji = new Map([...pojemnik.querySelectorAll("details[data-asystent-sekcja]")]
      .map(sekcja => [sekcja.dataset.asystentSekcja, sekcja.open]));
    pojemnik.replaceChildren();
    let crm = [], porownanieDostepne = false;
    try {
      crm = kontekstImportu().osoby;
      porownanieDostepne = true;
      if (tabelaAutomatyczna === wybranaTabela) asystent.pokazStatus(dodajTekst(pojemnik, "p", ""), statusOperacji("CRM_FORM_RECOGNIZED", { komunikat: "Formularz gotowy.", dzialanie: "" }, "formularz"));
    } catch { asystent.pokazStatus(dodajTekst(pojemnik, "p", ""), statusOperacji("CRM_TABLE_NOT_FOUND", {}, "formularz")); }
    const tabela = document.createElement("table");
    tabela.setAttribute("role", "table");
    tabela.setAttribute("aria-label", "Analiza uczestników");
    const naglowek = tabela.createTHead().insertRow();
    ["LP", "⇄", "Imię", "Nazwisko", "E-mail", "Status", "Akcje"].forEach(tekst => dodajTekst(naglowek, "th", tekst).setAttribute("role", "columnheader"));
    const rekordy = tabela.createTBody();
    const opisy = { gotowy: "✓ Gotowy", istnieje: "= Już w CRM", kolejnosc: "! Kolejność", mozliwy: "≈ Podobny", duplikat: "× Duplikat", pomin: "Pominięty", bledny: "! Sprawdź" };
    const szczegolyStatusow = { gotowy: "Gotowy do dodania.", istnieje: "Uczestnik już istnieje w CRM.", kolejnosc: "Sprawdź kolejność imienia i nazwiska.", mozliwy: "Możliwe dopasowanie do istniejącej osoby.", duplikat: "Wykryto duplikat.", pomin: "Uczestnik pominięty.", bledny: "Sprawdź poprawność danych." };
    const oceny = asystent.ocenImport(osobyImportu, crm);
    podsumowanieImportu = asystent.podsumujOcenyImportu(oceny, bledyImportu);
    const podsumowanie = podsumowanieImportu;
    const metryki = dodajTekst(pojemnik, "div", "", "podsumowanie");
    for (const [etykieta, liczba] of [["Wszystkie pozycje", podsumowanie.wszystkie], ["Do dodania", podsumowanie.gotowi], ["Do sprawdzenia", podsumowanie.wymagajacy], ["Pomijane", podsumowanie.pominieci + podsumowanie.istniejacy + podsumowanie.duplikaty]]) {
      const metryka = dodajTekst(metryki, "div", etykieta, "metryka");
      dodajTekst(metryka, "strong", liczba);
    }
    const statusPodsumowania = rejestrStatusow.dodaj(asystent.utworzStatus(podsumowanie.wymagajacy || podsumowanie.blokadaLimitu ? "PARTICIPANTS_REVIEW_REQUIRED" : "PARTICIPANTS_ANALYZED", {
      komunikat: podsumowanie.wymagajacy || podsumowanie.blokadaLimitu ? "Popraw albo wyklucz wskazane pozycje." : "Analiza zakończona.",
      dzialanie: "",
      kontekst: { operacja: "analiza", liczba: podsumowanie.rozpoznani }
    }), "analiza");
    asystent.pokazStatus(dodajTekst(pojemnik, "p", ""), statusPodsumowania);
    if (!porownanieDostepne) dodajTekst(pojemnik, "p", "Porównanie z CRM niedostępne — duplikaty w CRM nie zostały sprawdzone.", "pomoc");
    element("dodaj-hurtowo").textContent = `Dodaj ${podsumowanie.gotowi} uczestników`;
    oceny.forEach(({ osoba, stan, kandydaci, wynikAnalizy }, indeks) => {
      if (!numeryRekordow.has(osoba)) numeryRekordow.set(osoba, ++kolejnyRekord);
      const kluczRekordu = "uczestnik-" + numeryRekordow.get(osoba);
      const wiersz = rekordy.insertRow();
      wiersz.dataset.wierszZrodla = osoba.wiersz;
      [indeks + 1, "", osoba.firstName, osoba.lastName, osoba.email || "—", opisy[stan]].forEach(tekst => dodajTekst(wiersz, "td", tekst));
      wiersz.cells[5].textContent = "";
      const znacznik = dodajTekst(wiersz.cells[5], "span", opisy[stan]);
      znacznik.className = "znacznik-statusu asystent-status-badge";
      znacznik.dataset.stan = stan;
      znacznik.title = wynikAnalizy + " · " + szczegolyStatusow[stan];
      znacznik.setAttribute("role", "img");
      znacznik.setAttribute("aria-label", znacznik.title);
      let akcje = wiersz.insertCell();
      function dodajSekcje(rodzic, nazwa, tytul) {
        const sekcja = dodajTekst(rodzic, "details", "");
        sekcja.dataset.asystentSekcja = kluczRekordu + "-" + nazwa;
        sekcja.open = stanySekcji.get(sekcja.dataset.asystentSekcja) ?? false;
        dodajTekst(sekcja, "summary", tytul);
        return sekcja;
      }
      if (["duplikat", "istnieje"].includes(stan)) akcje = dodajSekcje(akcje, "decyzja", "Decyzja");
      for (const [nazwa, kolumna] of [["firstName", 2], ["lastName", 3], ["email", 4]]) {
        const edytor = document.createElement("input"); edytor.value = osoba[nazwa]; edytor.disabled = importTrwa;
        edytor.className = "edycja-uczestnika";
        // Zapas dla przeglądarek bez field-sizing: szerokość pola wynika z najdłuższej wartości, bez obcinania.
        edytor.size = Math.max(4, String(osoba[nazwa] ?? "").length);
        edytor.title = osoba[nazwa] || "Dodaj e-mail";
        edytor.dataset.asystentKlucz = kluczRekordu + ":" + nazwa;
        edytor.placeholder = "—";
        edytor.setAttribute("aria-label", ({ firstName: "Imię", lastName: "Nazwisko", email: "E-mail" })[nazwa] + " — rekord " + (indeks + 1));
        wiersz.cells[kolumna].replaceChildren(edytor);
        const zatwierdz = opoznij => {
          const wartosc = nazwa === "email" ? edytor.value.trim() : asystent.normalizujNazwe(edytor.value);
          if (wartosc === osoba[nazwa]) return;
          odswiezPoZmianieUczestnika(() => {
            osoba[nazwa] = wartosc;
            osoba.powtorzeniePotwierdzone = false;
            osoba.decyzja = ""; osoba.kolejnoscPotwierdzona = true;
            asystent.aktualizujNazwy(osoba);
          }, opoznij);
        };
        edytor.addEventListener("blur", () => zatwierdz(true));
        edytor.addEventListener("keydown", zdarzenie => {
          if (zdarzenie.key === "Enter") { zdarzenie.preventDefault(); zatwierdz(false); }
        });
      }
      const przycisk = (tekst, dzialanie, komorka = akcje) => {
        const kontrolka = dodajTekst(komorka, "button", tekst);
        kontrolka.type = "button";
        kontrolka.dataset.asystentKlucz = kluczRekordu + ":" + tekst;
        kontrolka.disabled = importTrwa;
        kontrolka.addEventListener("click", () => odswiezPoZmianieUczestnika(dzialanie));
        return kontrolka;
      };
      const zamiana = przycisk("⇄", () => asystent.zamienImieNazwisko(osoba), wiersz.cells[1]);
      zamiana.className = "zamiana-nazwy";
      zamiana.title = "Zamień imię i nazwisko";
      zamiana.setAttribute("aria-label", "Zamień imię i nazwisko uczestnika");
      if (stan === "kolejnosc") przycisk("Potwierdź kolejność", () => { osoba.kolejnoscPotwierdzona = true; asystent.aktualizujNazwy(osoba); });
      if (["duplikat", "istnieje"].includes(stan)) przycisk("To inna osoba — dodaj osobno", () => { osoba.powtorzeniePotwierdzone = true; osoba.decyzja = "nowa"; });
      if (osoba.dodatkowe?.length) {
        const szczegoly = dodajSekcje(akcje, "dodatkowe-dane", "Dodatkowe dane — sprawdź");
        dodajTekst(szczegoly, "p", osoba.dodatkowe.join(" · "));
        dodajTekst(szczegoly, "p", osoba.wejscie);
        if (!osoba.dodatkowePotwierdzone) przycisk("Potwierdź pominięcie dodatkowych danych", () => { osoba.dodatkowePotwierdzone = true; });
      }
      if (kandydaci.length && !["istnieje", "duplikat", "pomin"].includes(stan)) {
        dodajTekst(akcje, "p", `Możliwy istniejący uczestnik: ${kandydaci.join(", ")}`);
        przycisk("To ta sama osoba", () => { osoba.decyzja = "ta-sama"; });
        przycisk("Dodaj jako nową", () => { osoba.decyzja = "nowa"; });
      }
      przycisk("Pomiń", () => { osoba.decyzja = "pomin"; });
      if (!osoba.email) {
        const dodajEmail = dodajTekst(akcje, "button", "@");
        dodajEmail.type = "button";
        dodajEmail.className = "dodaj-email";
        dodajEmail.disabled = importTrwa;
        dodajEmail.dataset.asystentKlucz = kluczRekordu + ":dodaj-email";
        dodajEmail.title = "Dodaj e-mail";
        dodajEmail.setAttribute("aria-label", "Dodaj e-mail — rekord " + (indeks + 1));
        dodajEmail.addEventListener("click", () => {
          wiersz.cells[4].classList.add("email-odsloniety");
          wiersz.cells[4].querySelector("input").focus();
        });
      }
    });
    bledyImportu.forEach(blad => {
      const wiersz = rekordy.insertRow();
      wiersz.dataset.wierszZrodla = blad.wiersz || Number.MAX_SAFE_INTEGER;
      [blad.wiersz, "—", "—", "—", "—", `× BŁĘDNY REKORD: ${blad.powod}`, ""].forEach(tekst => dodajTekst(wiersz, "td", tekst));
      wiersz.cells[5].textContent = "";
      const znacznik = dodajTekst(wiersz.cells[5], "span", opisy.bledny);
      znacznik.className = "znacznik-statusu asystent-status-badge";
      znacznik.dataset.stan = "bledny";
      znacznik.title = (blad.wynikAnalizy || "BŁĄD PARSOWANIA") + " · " + szczegolyStatusow.bledny + " " + blad.powod;
      znacznik.setAttribute("role", "img");
      znacznik.setAttribute("aria-label", znacznik.title);
      dodajTekst(wiersz.cells[6], "p", `${blad.wynikAnalizy || "BŁĄD PARSOWANIA"}: ${blad.powod}`, "opis-bledu");
      if (blad.wiersz > 0) {
        const pole = document.createElement("input"); pole.value = blad.wejscie ?? element("faktyczna").value.split(/\r?\n/)[blad.wiersz - 1] ?? ""; pole.disabled = importTrwa;
        pole.setAttribute("aria-label", "Popraw rekord " + blad.wiersz); wiersz.cells[6].append(pole);
        const popraw = dodajTekst(wiersz.cells[6], "button", "Sprawdź poprawkę"); popraw.disabled = importTrwa;
        popraw.addEventListener("click", () => {
          const wynik = asystent.parsujListe(pole.value);
          if (wynik.bledy.length || wynik.osoby.length !== 1) { komunikat("PARTICIPANT_INVALID", "Wpisz jedną poprawną osobę."); return; }
          osobyImportu.push(asystent.rozwiazListe([{ ...wynik.osoby[0], wiersz: blad.wiersz }], trybImportu, crm)[0]);
          osobyImportu.sort((pierwsza, druga) => pierwsza.wiersz - druga.wiersz);
          bledyImportu = bledyImportu.filter(wpis => wpis !== blad); wyczyscWynik(); pokazPodgladImportu();
        });
        const pomin = dodajTekst(wiersz.cells[6], "button", "Wyklucz"); pomin.disabled = importTrwa;
        pomin.addEventListener("click", () => { bledyImportu = bledyImportu.filter(wpis => wpis !== blad); wyczyscWynik(); pokazPodgladImportu(); });
      }
    });
    [...rekordy.rows].sort((pierwszy, drugi) => Number(pierwszy.dataset.wierszZrodla) - Number(drugi.dataset.wierszZrodla)).forEach((wiersz, indeks) => {
      wiersz.cells[0].textContent = String(indeks + 1);
      rekordy.append(wiersz);
    });
    // Jawne role zachowują semantykę również po zmianie komórek w siatkę kart.
    tabela.querySelectorAll("thead, tbody").forEach(grupa => grupa.setAttribute("role", "rowgroup"));
    tabela.querySelectorAll("tr").forEach(wiersz => wiersz.setAttribute("role", "row"));
    tabela.querySelectorAll("td").forEach(komorka => komorka.setAttribute("role", "cell"));
    const przewijanie = document.createElement("div");
    przewijanie.className = "przewijanie-tabeli";
    przewijanie.append(tabela);
    pojemnik.append(przewijanie);
  }

  function analizujListeImportu() {
    wyczyscWynik();
    const wynik = pobierzAnalizeListy();
    tekstImportu = element("faktyczna").value;
    trybImportu = element("kolejnosc").value;
    let crm = [];
    try { crm = kontekstImportu().osoby; } catch { /* Podgląd wskaże brak kontekstu CRM. */ }
    osobyImportu = asystent.rozwiazListe(wynik.osoby, trybImportu, crm);
    bledyImportu = wynik.bledy;
    element("akcje-uczestnikow").hidden = false;
    pokazPodgladImportu();
    stanImportu = { stan: "podglad", wykonane: 0, razem: podsumowanieImportu.gotowi };
    statusOperacji(podsumowanieImportu.wymagajacy || podsumowanieImportu.blokadaLimitu ? "PARTICIPANTS_REVIEW_REQUIRED" : "PARTICIPANTS_ANALYZED", { kontekst: { operacja: "analiza", liczba: podsumowanieImportu.rozpoznani } });
  }

  function ustawBlokadeImportu(trwa) {
    ["przygotuj-import", "ponow-import", "kontynuuj-import", "analizuj-liste", "zamien-wszystkie", "dodaj-hurtowo", "dodaj-brakujacych", "porownaj", "faktyczna", "kolejnosc", "tabela", "nazwa", "nazwisko", "odczytaj-dodaj", "przycisk-dodaj", "pusty-uczestnik", "liczba-pustych"].forEach(nazwa => { element(nazwa).disabled = trwa; });
    element("cofnij-czyszczenie").disabled = trwa || !ostatnieWklejenie?.oczyszczona || ostatnieWklejenie.aktualna === ostatnieWklejenie.oryginal;
    element("anuluj-import").hidden = !trwa;
  }
  async function importujUczestnikow() {
    if (importTrwa) return;
    importTrwa = true; importAnulowany = false;
    let anulowano = () => false;
    let etap = "kontrola";
    let liczba = 0;
    let razem = 0;
    let bladImportu = false;
    let rozpoczal = false;
    try {
      asystent.sprawdzKontekstPanelu?.();
      if (tekstImportu !== element("faktyczna").value || trybImportu !== element("kolejnosc").value || !osobyImportu.length) throw new Error("Najpierw analizuj aktualną listę i sprawdź podgląd.");
      if (bledyImportu.some(blad => blad.wiersz === 0)) throw new Error("Przekroczono limit 500 osób.");
      if (wybranaTabela) asystent.sprawdzGotowoscWierszy(wybranaTabela);
      if (wznowienie) {
        if (wznowienie.kontekstOperacji !== undefined && !asystent.kontekstOperacjiAktualny(wznowienie.kontekstOperacji)) throw new Error("Nie można wznowić: zmienił się kontekst terminu CRM. Sprawdź częściowy rekord ręcznie.");
        if (!wznowienie.osoba.kolejnoscPotwierdzona || wznowienie.osoba.orientacja === "AMBIGUOUS" ||
            wznowienie.nazwy !== JSON.stringify([wznowienie.osoba.firstName, wznowienie.osoba.lastName])) throw new Error("Imię/Nazwisko częściowego rekordu zostały zmienione. Sprawdź wiersz CRM przed wznowieniem.");
        if (wznowienie.tekst !== tekstImportu || wznowienie.tryb !== trybImportu) throw new Error("Najpierw dokończ lub ręcznie sprawdź poprzedni częściowy rekord. Lista wznowienia została zmieniona.");
        if (wznowienie.tabela !== wybranaTabela || wznowienie.adres !== location.href || wznowienie.pola.some(({ pole }) => !pole.isConnected)) throw new Error("Nie można wznowić: CRM wymienił formularz. Sprawdź częściowo wpisany rekord ręcznie.");
        // Uzupełniamy ten sam zarezerwowany wiersz, nigdy nie tworzymy drugiego dla tego rekordu.
        for (const przypisanie of wznowienie.pola) {
          if (przypisanie.pole.value !== przypisanie.wartosc && przypisanie.pole.value !== wznowienie.poczatkowe.get(przypisanie.pole)) throw new Error("Wiersz wznowienia został zmieniony ręcznie. Sprawdź dane.");
        }
        etap = "pola";
        for (const { pole, wartosc } of wznowienie.pola) {
          if (wznowienie.kontekstOperacji !== undefined && !asystent.kontekstOperacjiAktualny(wznowienie.kontekstOperacji)) throw new Error("Zmieniono kontekst terminu podczas wznowienia.");
          if (pole.value !== wartosc) asystent.wpiszWartosc(pole, wartosc);
          if (!pole.isConnected || pole.value !== wartosc) throw new Error("CRM odrzucił wznowienie pola.");
        }
        wprowadzone.get(wznowienie.tabela).add(wznowienie.osoba.powtorzeniePotwierdzone ? wznowienie.osoba : asystent.kluczNazwy(wznowienie.osoba.nazwa));
        liczba++; wznowienie = null; rozpoczal = true;
      }
      const kontekst = kontekstImportu();
      const tabela = kontekst.opis.tabela;
      const adres = location.href;
      const kontekstOperacji = asystent.pobierzKontekstOperacji?.();
      const przycisk = asystent.rozpoznajPrzyciskDodaj(tabela) || (element("przycisk-dodaj").value !== "" ? przyciskiImportu[Number(element("przycisk-dodaj").value)] : null);
      const pamiec = wprowadzone.get(tabela) || new Set();
      wprowadzone.set(tabela, pamiec);
      const zatwierdzone = asystent.ocenImport(osobyImportu, kontekst.osoby).filter(wynik => wynik.stan === "gotowy" && !pamiec.has(wynik.osoba.powtorzeniePotwierdzone ? wynik.osoba : asystent.kluczNazwy(wynik.osoba.nazwa)));
      razem = zatwierdzone.length + liczba;
      if (!razem) { stanImportu = { stan: "podglad", wykonane: 0, razem: 0 }; statusOperacji("IMPORT_NOTHING_TO_ADD", {}, "postep-importu"); return; }
      const domyslne = pobierzDomyslneUczestnika();
      const policzPuste = opis => opis.wiersze.filter(wiersz => !wiersz.dataset.asystentImportRezerwacja &&
        !wiersz.querySelector('input[type="checkbox"]:checked') &&
        [...wiersz.querySelectorAll('input:not([type="hidden"]):not([type="checkbox"]),textarea,select')].every(pole => !pole.value.trim()) &&
        [kontekst.imie, kontekst.nazwisko].every(indeks => {
        const komorka = wiersz.cells[indeks];
        const pola = komorka?.querySelectorAll("input, textarea, select");
        return pola?.length === 1 && !pola[0].value.trim() && !komorka.textContent.trim();
      }));
      const brakujaceWiersze = Math.max(0, zatwierdzone.length - policzPuste(kontekst.opis).length);
      if (brakujaceWiersze && !przycisk) throw new Error("Wskaż potwierdzony przycisk CRM Dodaj.");
      importTrwa = true;
      stanImportu = asystent.modelPostepu({ stan: "trwa", etap, wykonane: liczba, razem });
      rozpoczal = true;
      importAnulowany = false;
      anulowano = () => importAnulowany || document.visibilityState !== "visible" || location.href !== adres || wybranaTabela !== tabela ||
        (kontekstOperacji !== undefined && !asystent.kontekstOperacjiAktualny(kontekstOperacji));
      ustawBlokadeImportu(true);
      pokazPodgladImportu();
      etap = "wiersze"; stanImportu.etap = etap;
      for (let proba = 0; proba < brakujaceWiersze; proba++) {
        if (anulowano()) break;
        const przed = policzPuste(kontekstImportu().opis).length;
        if (przed >= zatwierdzone.length) break;
        statusOperacji("IMPORT_ROWS_PROGRESS", { komunikat: `Tworzenie wierszy… ${proba} / ${brakujaceWiersze}`, kontekst: { operacja: "import", wykonane: proba, razem: brakujaceWiersze } }, "postep-importu");
        await asystent.dodajWierszImportu(tabela, asystent.rozpoznajPrzyciskDodaj(tabela) || przycisk, anulowano);
        if (anulowano()) break;
        const po = policzPuste(kontekstImportu().opis).length;
        if (po !== przed + 1) throw new Error("CRM nie zwiększył liczby pustych wierszy o jeden. Import zatrzymano.");
      }
      etap = "pola"; stanImportu.etap = etap;
      for (const { osoba } of zatwierdzone) {
        if (anulowano()) break;
        statusOperacji("IMPORT_PROGRESS", { komunikat: asystent.opisPostepu({ ...stanImportu, wykonane: liczba }), kontekst: { operacja: "import", wykonane: liczba, razem } }, "postep-importu");
        const aktualny = kontekstImportu();
        if (asystent.ocenImport([osoba], aktualny.osoby)[0].stan !== "gotowy") throw new Error("Zmieniła się ocena rekordu. Sprawdź aktualny podgląd przed wznowieniem.");
        const puste = policzPuste(aktualny.opis);
        const wiersz = puste[0];
        if (!wiersz) throw new Error("Brak przygotowanego pustego wiersza. CRM zmienił tabelę podczas importu.");
        if (anulowano()) break;
        const poDodaniu = asystent.znajdzTabele().find(opis => opis.tabela === tabela);
        if (!poDodaniu || JSON.stringify(poDodaniu.kolumny) !== JSON.stringify(kontekst.opis.kolumny)) throw new Error("Kolumny CRM zmieniły się podczas importu. Sprawdź tabelę.");
        const pola = asystent.przygotujWierszImportu(wiersz, kontekst.imie, kontekst.nazwisko, osoba, domyslne, kontekst.opis.kolumny);
        wiersz.dataset.asystentImportRezerwacja = "true";
        wznowienie = { tabela, adres, kontekstOperacji, osoba, nazwy: JSON.stringify([osoba.firstName, osoba.lastName]), pola, tekst: tekstImportu, tryb: trybImportu, poczatkowe: new Map(pola.map(({ pole }) => [pole, pole.value])) };
        for (const { pole, wartosc } of pola) {
          if (anulowano()) throw new Error("Zmieniono kontekst lub anulowano import. Sprawdź częściowy rekord.");
          if (!pole.isConnected) throw new Error("CRM wymienił pola podczas importu.");
          asystent.wpiszWartosc(pole, wartosc);
          if (!pole.isConnected || pole.value !== wartosc) throw new Error("CRM zmienił wpisane pole.");
        }
        if (pola.some(({ pole, wartosc }) => !pole.isConnected || pole.value !== wartosc)) throw new Error("CRM zmienił wpisane pola. Sprawdź ostatni wiersz ręcznie przed ponowieniem.");
        liczba++;
        pamiec.add(osoba.powtorzeniePotwierdzone ? osoba : asystent.kluczNazwy(osoba.nazwa));
        wznowienie = null;
        stanImportu = asystent.modelPostepu({ ...stanImportu, wykonane: liczba });
        statusOperacji("IMPORT_PROGRESS", { komunikat: asystent.opisPostepu({ ...stanImportu, wykonane: liczba }), kontekst: { operacja: "import", wykonane: liczba, razem } }, "postep-importu");
        await new Promise(rozwiaz => setTimeout(rozwiaz, 0));
      }
      stanImportu = asystent.modelPostepu({ stan: anulowano() ? "anulowany" : "zakonczony", etap: "weryfikacja", wykonane: liczba, razem });
      statusOperacji(anulowano() ? "IMPORT_CANCELLED" : "IMPORT_COMPLETED", { komunikat: `${anulowano() ? "Anulowano. " : ""}Dodano ${liczba} uczestników. ${asystent.opisPostepu(stanImportu)}`, kontekst: { operacja: "import", wykonane: liczba, razem } }, "postep-importu");
      element("ponow-import").hidden = !anulowano();
      if (!anulowano()) await usunOczekujacyImport();
    } catch (blad) {
      bladImportu = !anulowano();
      stanImportu = asystent.modelPostepu({ stan: anulowano() ? "anulowany" : liczba ? "czesciowy" : "zatrzymany", etap, wykonane: liczba, razem: razem || osobyImportu.length, bledy: bladImportu ? 1 : 0 });
      statusOperacji(anulowano() ? "IMPORT_CANCELLED" : "IMPORT_FAILED", { komunikat: `Dodano ${liczba} z ${razem || osobyImportu.length}. Import zatrzymany na rekordzie ${wznowienie?.osoba.wiersz || liczba + 1}.`, szczegoly: `${blad.message} ${asystent.opisPostepu(stanImportu)}`, kontekst: { operacja: "import", wykonane: liczba, razem } }, "postep-importu");
      element("ponow-import").hidden = !rozpoczal;
      element("ponow-import").textContent = `Ponów od rekordu ${wznowienie?.osoba.wiersz || liczba + 1}`;
    } finally {
      importTrwa = false;
      ustawBlokadeImportu(false);
      pokazPodgladImportu();
      if (rozpoczal) {
        historia.unshift({ data: new Date().toISOString(), typ: "Import uczestników", liczba: osobyImportu.length,
          dodane: liczba, pominiete: Math.max(0, osobyImportu.length - razem), bledne: bladImportu ? 1 : 0, widok: location.pathname });
        historia = historia.slice(0, 50); pokazHistorie(); await zapisz("asystentHistoria", historia);
      }
    }
  }

  element("analizuj-liste").addEventListener("click", analizujListeImportu);
  element("przygotuj-import").addEventListener("click", async () => {
    analizujListeImportu();
    try {
      const kontekst = kontekstImportu();
      if (!kontekst.opis.wiersze.some(wiersz => wiersz.cells[kontekst.imie]?.querySelector('input:not([readonly]):not([disabled])'))) await zachowajImport();
    } catch { await zachowajImport(); }
  });
  element("kontynuuj-import").addEventListener("click", async () => {
    if (!oczekujacyImport || Date.now() - oczekujacyImport.czas >= 2 * 60 * 60 * 1000) { await usunOczekujacyImport(); return; }
    osobyImportu = oczekujacyImport.osoby; bledyImportu = []; trybImportu = oczekujacyImport.kolejnosc;
    element("faktyczna").value = osobyImportu.map(osoba => osoba.wejscie).join("\n"); tekstImportu = element("faktyczna").value;
    element("kolejnosc").value = trybImportu; element("akcje-uczestnikow").hidden = false;
    pokazPodgladImportu(); statusOperacji("IMPORT_PREVIEW_READY", {}, "postep-importu");
  });
  element("usun-import").addEventListener("click", () => { void usunOczekujacyImport(); });
  element("ponow-import").addEventListener("click", importujUczestnikow);
  element("zamien-wszystkie").addEventListener("click", () => odswiezPoZmianieUczestnika(() => osobyImportu.forEach(asystent.zamienImieNazwisko)));
  element("odczytaj-dodaj").addEventListener("click", () => {
    przyciskAutomatyczny = null;
    przyciskiImportu = asystent.przyciskiDodawania();
    element("przycisk-dodaj").replaceChildren();
    dodajOpcje(element("przycisk-dodaj"), "", "Wybierz sprawdzony przycisk");
    przyciskiImportu.forEach((przycisk, indeks) => dodajOpcje(element("przycisk-dodaj"), indeks, `Dodaj ${indeks + 1} · ${przycisk.id || przycisk.name || przycisk.parentElement.textContent.trim().slice(0, 80)}`));
  });
  element("dodaj-hurtowo").addEventListener("click", importujUczestnikow);
  element("dodaj-brakujacych").addEventListener("click", () => { if (porownanieAktywne) void importujUczestnikow(); });
  element("anuluj-import").addEventListener("click", () => { importAnulowany = true; asystent.sprawdzOczekiwaniaWierszy(); });
  document.addEventListener("visibilitychange", () => {
    if (importTrwa && document.visibilityState !== "visible") {
      importAnulowany = true;
      asystent.sprawdzOczekiwaniaWierszy();
    }
  });

  function podpisUczestnikow(osoby) {
    return JSON.stringify(osoby.map(osoba => osoba.nazwa));
  }
  let sekcjeListCRM = new WeakMap();
  let numerListyCRM = 0;
  function pokazListeCRM(osoby) {
    podpisListyCRM = podpisUczestnikow(osoby);
    const listaCRM = element("lista-crm");
    const poprzednia = sekcjeListCRM.get(wybranaTabela);
    listaCRM.replaceChildren();
    const szczegoly = document.createElement("details");
    szczegoly.dataset.asystentSekcja = poprzednia?.dataset.asystentSekcja ?? "lista-uczestnikow-" + ++numerListyCRM;
    szczegoly.open = poprzednia?.open ?? false;
    sekcjeListCRM.set(wybranaTabela, szczegoly);
    dodajTekst(szczegoly, "summary", `Odczytano ${osoby.length} uczestników — sprawdź listę`);
    const lista = document.createElement("ul");
    osoby.forEach(osoba => dodajTekst(lista, "li", osoba.nazwa));
    szczegoly.append(lista);
    listaCRM.append(szczegoly);
  }
  async function dodajHistorie(typ, liczba) {
    historia.unshift({ data: new Date().toISOString(), typ, liczba });
    historia = historia.slice(0, 50);
    pokazHistorie();
    await zapisz("asystentHistoria", historia);
  }
  function pokazHistorie() {
    element("historia").replaceChildren();
    historia.forEach(wpis => dodajTekst(element("historia"), "p", `${new Date(wpis.data).toLocaleString("pl-PL")} · ${wpis.typ} · ${wpis.liczba}${wpis.typ === "Import uczestników" ? ` · dodano ${wpis.dodane} · pominięto ${wpis.pominiete} · błędne ${wpis.bledne}` : ""}`));
    if (!historia.length) dodajTekst(element("historia"), "p", "Brak zapisanych operacji.");
  }
  function porownaj() {
    wyczyscWynik();
    try {
      if (tekstImportu !== element("faktyczna").value || trybImportu !== element("kolejnosc").value) throw new Error("Najpierw analizuj aktualną listę.");
      const lista = { osoby: osobyImportu, bledy: bledyImportu };
      if (lista.bledy.length) throw new Error(lista.bledy.map(blad => `Wiersz ${blad.wiersz}: ${blad.powod}`).join(" "));
      if (!lista.osoby.length) throw new Error("Wklej co najmniej jedną osobę. Pusta lista nie oznacza nieobecności wszystkich uczestników.");
      const osoby = pobierzUczestnikow();
      pokazListeCRM(osoby);
      const wynik = asystent.porownajUczestnikow(osoby, lista.osoby);
      element("dodaj-brakujacych").hidden = !osoby.length;
      const podsumowanie = wynik.podsumowanie;
      dodajTekst(element("wynik"), "h2", "PORÓWNANIE UCZESTNIKÓW");
      [`Lista CRM: ${podsumowanie.crm}`, `Lista faktyczna: ${podsumowanie.faktyczna}`, `Zgodne: ${podsumowanie.zgodne}`, `Do weryfikacji: ${podsumowanie.weryfikacja}`, `Do sprawdzenia: ${podsumowanie.brak}`, `Nieznalezione w CRM: ${podsumowanie.nowe}`].forEach(tekst => dodajTekst(element("wynik"), "p", tekst));
      if (podsumowanie.weryfikacjaListy) dodajTekst(element("wynik"), "p", `Pozycje listy faktycznej do weryfikacji: ${podsumowanie.weryfikacjaListy}. Przy duplikatach i wielu kandydaturach liczby mogą się różnić.`);
      const listaWynikow = document.createElement("ul");
      const opisy = { zgodny: "🟢 zgodny", weryfikacja: "🟠 do weryfikacji", brak: "🔴 do sprawdzenia", nowy: "🆕 nie znaleziono w CRM" };
      wynik.wynikiCRM.forEach(rekord => {
        rekord.osoba.element.classList.add(`asystent-crm-${rekord.stan}`);
        dodajTekst(listaWynikow, "li", `${rekord.osoba.nazwa} — ${opisy[rekord.stan]}${rekord.kandydaci.length ? `; możliwe: ${rekord.kandydaci.join(", ")}` : ""}${rekord.powod ? `; ${rekord.powod}` : ""}`, rekord.stan);
      });
      wynik.wynikiListy.filter(rekord => rekord.stan !== "zgodny").forEach(rekord => dodajTekst(listaWynikow, "li", `Lista faktyczna: ${rekord.osoba.nazwa} — ${opisy[rekord.stan]}${rekord.powod ? `; ${rekord.powod}` : ""}`, rekord.stan));
      element("wynik").append(listaWynikow);
      podpisWyniku = podpisUczestnikow(osoby);
      porownanieAktywne = true;
      loguj("Porównanie", podsumowanie);
      komunikat("COMPARISON_COMPLETED", "Porównano widoczne rekordy. Pomarańczowe pozycje wymagają ręcznej weryfikacji.", { operacja: "porownanie", liczba: osoby.length });
      void dodajHistorie("Porównanie uczestników", osoby.length);
    } catch (blad) { komunikat("COMPARISON_FAILED", blad.message, { operacja: "porownanie" }); }
  }
  function pokazDane() {
    element("dane").replaceChildren();
    asystent.polaZgloszenia.filter(pole => daneZgloszenia[pole.klucz] !== undefined).forEach(pole => dodajTekst(element("dane"), "p", `${pole.etykieta}: ${daneZgloszenia[pole.klucz]}`));
    if (!Object.keys(daneZgloszenia).length) dodajTekst(element("dane"), "p", "Brak rozpoznanych danych.");
  }
  async function usunDane() {
    clearTimeout(terminDanych);
    daneZgloszenia = {};
    element("wiadomosc").value = "";
    uniewaznijPrzypisania();
    pokazDane();
    try { await chrome.storage.local.remove("asystentDane"); }
    catch { komunikat("STORAGE_FAILED", "Nie udało się usunąć lokalnych danych. Sprawdź rozszerzenie."); }
  }
  function ustawWygasanie(czas) {
    clearTimeout(terminDanych);
    terminDanych = setTimeout(() => { void usunDane(); komunikat("WORK_DATA_EXPIRED", "Dane zgłoszenia wygasły po 2 godzinach."); }, Math.max(0, czas + 2 * 60 * 60 * 1000 - Date.now()));
  }
  function przygotujPrzypisania() {
    uniewaznijPrzypisania();
    const kluczeKlienta = ["firma", "ulica", "kod", "miastoFirmy", "telefonFirmy", "emailFirmy", "nip", "osoba"];
    const dane = asystent.polaZgloszenia.filter(pole => daneZgloszenia[pole.klucz] !== undefined && (element("zakres").value !== "klient" || kluczeKlienta.includes(pole.klucz)));
    const pola = asystent.znajdzPola();
    const formularzTerminu = globalThis.AsystentFormularzTerminu;
    const termin = formularzTerminu?.rozpoznajNowyTermin();
    if (!dane.length || !pola.length) { komunikat("AUTOFILL_DATA_MISSING", "Brak danych lub widocznych pól formularza CRM."); return; }
    dodajTekst(element("przypisania"), "p", "Sprawdź wartości i ręcznie zatwierdź każde przypisanie. Istniejące wartości wybranych pól zostaną zastąpione. Formularz nie zostanie zapisany.", "pomoc");
    dane.forEach(definicja => {
      const pojemnik = document.createElement("div");
      pojemnik.className = "przypisanie";
      const etykieta = document.createElement("label");
      const zgoda = document.createElement("input");
      zgoda.type = "checkbox";
      etykieta.append(zgoda, document.createTextNode(` ${definicja.etykieta}: ${daneZgloszenia[definicja.klucz]}`));
      pojemnik.append(etykieta);
      const wybor = document.createElement("select");
      wybor.setAttribute("aria-label", `Pole CRM dla: ${definicja.etykieta}`);
      dodajOpcje(wybor, "", "Nie uzupełniaj");
      const okreslenia = [...definicja.okreslenia];
      if (definicja.klucz === "osoba" && element("zakres").value === "klient") okreslenia.unshift("osoba kontaktowa");
      const dotyczyOsrodka = !!termin && definicja.klucz === "miastoSzkolenia";
      const osrodek = dotyczyOsrodka ? formularzTerminu.poleOsrodka(termin, pola) : null;
      const kandydaci = dotyczyOsrodka ? (osrodek ? [{ pole: osrodek, etykieta: "Ośrodek" }] : []) : pola;
      const oceny = kandydaci.map((opis, indeks) => ({ opis, indeks, punkty: dotyczyOsrodka ? 100 : asystent.ocenPole(opis, okreslenia) }))
        .sort((pierwszy, drugi) => drugi.punkty - pierwszy.punkty);
      oceny.forEach(({ opis, indeks, punkty }) => dodajOpcje(wybor, indeks, `${opis.etykieta.slice(0, 90)} · ${opis.pole.type || "select"}${punkty ? ` · dopasowanie ${punkty}` : ""}`));
      const najlepsze = oceny.filter(ocena => ocena.punkty === oceny[0].punkty && ocena.punkty >= 80);
      if (najlepsze.length === 1) wybor.value = String(najlepsze[0].indeks);
      const aktualna = dodajTekst(pojemnik, "p", "", "pomoc");
      let poprzedniaWartosc, dopasowanieOsrodka;
      const pokazAktualna = () => {
        const pole = wybor.value === "" ? null : kandydaci[Number(wybor.value)]?.pole;
        poprzedniaWartosc = pole ? (["radio", "checkbox"].includes(pole.type) ? pole.checked : pole.value) : null;
        zgoda.checked = false;
        if (dotyczyOsrodka) {
          dopasowanieOsrodka = formularzTerminu.dopasujOsrodek(pole, daneZgloszenia[definicja.klucz]);
          const { obecna, opcja, wartosc, komunikat } = dopasowanieOsrodka;
          aktualna.textContent = pole ? `Obecnie: ${obecna || "(puste)"}. ${komunikat || `Propozycja: ${opcja?.label || wartosc}.`}` : komunikat;
          zgoda.disabled = wartosc === undefined || !pole || poprzedniaWartosc === wartosc;
        } else aktualna.textContent = pole ? `Obecnie: ${["radio", "checkbox"].includes(pole.type) ? (pole.checked ? "zaznaczone" : "niezaznaczone") : pole.value || "(puste)"}` : "Nie wskazano pola.";
      };
      wybor.addEventListener("change", pokazAktualna);
      pokazAktualna();
      pojemnik.append(wybor);
      element("przypisania").append(pojemnik);
      przypisania.push({ definicja, zgoda, wybor, pola: kandydaci, odczytajPoprzednia: () => poprzedniaWartosc,
        terminOsrodka: dotyczyOsrodka ? termin : null, odczytajOsrodek: () => dopasowanieOsrodka });
    });
    element("wypelnij").hidden = false;
    komunikat("AUTOFILL_MAPPING_READY", "Przygotowano propozycje. Zaznacz pola, których przypisanie zostało sprawdzone.");
  }
  function wypelnij() {
    try {
      asystent.sprawdzKontekstPanelu?.();
      const kontekstOperacji = asystent.pobierzKontekstOperacji?.();
      const zatwierdzone = przypisania.filter(przypisanie => przypisanie.zgoda.checked);
      if (!zatwierdzone.length) throw new Error("Zatwierdź przynajmniej jedno przypisanie.");
      const uzyte = new Set();
      // Cała walidacja odbywa się przed pierwszą zmianą.
      const operacje = zatwierdzone.map(przypisanie => {
        const pole = przypisanie.wybor.value === "" ? null : przypisanie.pola[Number(przypisanie.wybor.value)]?.pole;
        if (!pole) throw new Error("Zatwierdzono przypisanie bez wskazanego pola.");
        const obecnaWartosc = ["checkbox", "radio"].includes(pole.type) ? pole.checked : pole.value;
        if (obecnaWartosc !== przypisanie.odczytajPoprzednia()) throw new Error("Wartość pola zmieniła się od przygotowania przypisania. Przygotuj podgląd ponownie.");
        if (uzyte.has(pole)) throw new Error("Kilka wartości przypisano do tego samego pola. Popraw przypisania.");
        uzyte.add(pole);
        const pierwotna = daneZgloszenia[przypisanie.definicja.klucz];
        if (przypisanie.terminOsrodka) {
          const formularzTerminu = globalThis.AsystentFormularzTerminu;
          const { wartosc, opcja, obecna } = przypisanie.odczytajOsrodek();
          const sprawdzOsrodek = (wpisano = false) => {
            const termin = formularzTerminu.rozpoznajNowyTermin();
            if (!formularzTerminu.czyTenSamTermin(przypisanie.terminOsrodka, termin) || formularzTerminu.poleOsrodka(termin) !== pole) {
              throw new Error("Formularz Ośrodka zmienił się. Przygotuj podgląd ponownie.");
            }
            const dopasowanie = formularzTerminu.dopasujOsrodek(pole, pierwotna);
            if (wartosc === undefined || dopasowanie.wartosc !== wartosc || dopasowanie.opcja !== opcja ||
                (wpisano ? pole.value !== wartosc : dopasowanie.obecna !== obecna)) {
              throw new Error("Ośrodek lub jego opcje zmieniły się. Przygotuj podgląd ponownie.");
            }
          };
          sprawdzOsrodek();
          if (!opcja) asystent.przygotujWartosc(pole, wartosc);
          return { pole, wartosc, sprawdzOsrodek };
        }
        return { pole, pierwotna, wartosc: asystent.przygotujWartosc(pole, pierwotna) };
      });
      let wykonane = 0;
      try {
        operacje.forEach(operacja => {
          if (kontekstOperacji !== undefined && !asystent.kontekstOperacjiAktualny(kontekstOperacji)) throw new Error("Zmieniono kontekst formularza.");
          if (operacja.sprawdzOsrodek) {
            operacja.sprawdzOsrodek();
            const sprawdz = () => operacja.sprawdzOsrodek(true);
            asystent.wpiszWartosc(operacja.pole, operacja.wartosc, sprawdz);
            globalThis.AsystentFormularzTerminu.odswiezWyborTerminu(operacja.pole, sprawdz);
          } else {
            asystent.przygotujWartosc(operacja.pole, operacja.pierwotna);
            asystent.wpiszWartosc(operacja.pole, operacja.wartosc);
          }
          wykonane++;
        });
      } catch {
        throw new Error(`CRM zmienił formularz w trakcie operacji. Uzupełniono ${wykonane} pól. Sprawdź dane i przygotuj przypisania ponownie.`);
      }
      uniewaznijPrzypisania();
      komunikat("AUTOFILL_COMPLETED", `Uzupełniono ${wykonane} pól. Sprawdź formularz przed ręcznym zapisaniem w CRM.`, { operacja: "autofill", wykonane });
      void dodajHistorie("Uzupełnienie pól", wykonane);
    } catch (blad) { komunikat("AUTOFILL_FAILED", blad.message, { operacja: "autofill" }); }
  }
  function pobierzDomyslneUczestnika() {
    return asystent.domyslneUczestnika({ rola: element("domyslna-rola").value, telefon: element("domyslny-telefon").value,
      telefon2: element("domyslny-telefon2").value, email: element("domyslny-email").value });
  }
  for (const nazwa of ["domyslna-rola", "domyslny-telefon", "domyslny-telefon2", "domyslny-email"]) element(nazwa).addEventListener("change", () => { void zapisz("asystentDomyslneUczestnika", pobierzDomyslneUczestnika()); });
  async function dodajPustychUczestnikow() {
    if (importTrwa) return;
    importTrwa = true; importAnulowany = false;
    ustawBlokadeImportu(true);
    if (osobyImportu.length) pokazPodgladImportu();
    const liczba = Number(element("liczba-pustych").value);
    stanImportu = asystent.modelPostepu({ stan: "oczekujacy", razem: liczba });
    try {
      asystent.sprawdzKontekstPanelu?.();
      await asystent.wstawPustegoUczestnika(pobierzDomyslneUczestnika(), undefined, liczba, {
        anulowano: () => importAnulowany || document.visibilityState !== "visible",
        postep: dane => {
          stanImportu = asystent.modelPostepu(dane);
          statusOperacji(dane.stan === "zakonczony" ? "EMPTY_PARTICIPANTS_ADDED" : "IMPORT_PROGRESS", {
            komunikat: asystent.opisPostepu(stanImportu), kontekst: { operacja: "puste-rekordy", wykonane: dane.wykonane, razem: liczba }
          }, "postep-importu");
        }
      });
      komunikat("EMPTY_PARTICIPANTS_ADDED", "✓ Dodano " + liczba + (liczba === 1 ? " pustego uczestnika." : " pustych uczestników.") + " Sprawdź formularz przed zapisaniem w CRM.", { operacja: "puste-rekordy", liczba });
    } catch (blad) {
      stanImportu = asystent.modelPostepu({ ...stanImportu, stan: importAnulowany ? "anulowany" : "zatrzymany", bledy: importAnulowany ? 0 : 1 });
      statusOperacji(importAnulowany ? "IMPORT_CANCELLED" : "EMPTY_PARTICIPANTS_FAILED", { komunikat: asystent.opisPostepu(stanImportu), szczegoly: blad.message }, "postep-importu");
      komunikat("EMPTY_PARTICIPANTS_FAILED", blad.message, { operacja: "puste-rekordy" });
    } finally {
      importTrwa = false; ustawBlokadeImportu(false);
      if (osobyImportu.length) pokazPodgladImportu();
    }
  }
  element("pusty-uczestnik").addEventListener("click", dodajPustychUczestnikow);
  element("liczba-pustych").addEventListener("keydown", zdarzenie => {
    if (zdarzenie.key === "Enter") { zdarzenie.preventDefault(); void dodajPustychUczestnikow(); }
  });

  element("uzupelnij-opcje-pustego").addEventListener("click", () => {
    if (importTrwa) return;
    try {
      asystent.sprawdzKontekstPanelu?.();
      const wynik = asystent.uzupelnijOpcjePustegoUczestnika({
        status: element("pusty-status").value,
        emailZglaszajacego: element("pusty-email-zglaszajacego").value,
        emailFaktury: element("pusty-email-faktury").value,
        usluga: element("pusty-usluga").value
      });
      if (!wynik) {
        komunikat("AUTOFILL_DATA_MISSING", "Anulowano nadpisanie. Wartości pozostały bez zmian.");
        return;
      }
      const podsumowanie = [
        wynik.zmienione.length && "Uzupełniono: " + wynik.zmienione.join(", ") + ".",
        wynik.zgodne.length && "Już zgodne: " + wynik.zgodne.join(", ") + ".",
        wynik.pominiete.length && "Pominięto z powodu braku adresu: " + wynik.pominiete.join(", ") + ".",
        "Sprawdź formularz przed zapisaniem w CRM."
      ].filter(Boolean).join(" ");
      statusOperacji(wynik.pominiete.length ? "AUTOFILL_DATA_MISSING" : "AUTOFILL_COMPLETED", {
        komunikat: podsumowanie, pelnySukces: true
      });
    } catch (blad) { komunikat("AUTOFILL_FAILED", blad.message); }
  });

  let sygnaturaWartosciTabeli;
  let sygnaturaNawigacji;
  function odczytajWartosciTabeli() {
    return wybranaTabela && JSON.stringify([...wybranaTabela.querySelectorAll("input,select,textarea")]
      .map(pole => [pole.value, pole.checked]));
  }
  function przygotujMigawke() {
    if (terminOdswiezenia !== undefined || location.href !== ostatniAdres || !gospodarz.isConnected ||
        sygnaturaWartosciTabeli !== odczytajWartosciTabeli()) odswiezWidok();
  }
  function odswiezWidok(zmienionyKontekst = false) {
    clearTimeout(terminOdswiezenia);
    terminOdswiezenia = undefined;
    element("opcje-pustego-uczestnika").hidden = !asystent.formularzOpcjiPustegoUczestnika();
    element("pusta-partia").hidden = !asystent.formularzDodajWielu();
    if (!gospodarz.isConnected) document.body?.append(gospodarz);
    if (location.href !== ostatniAdres || zmienionyKontekst) {
      ustawDiagnostyke();
      ostatniAdres = location.href;
      sekcjeListCRM = new WeakMap();
      asystent.wyczyscAkcjeDrukow();
      wyczyscWynik();
      uniewaznijPrzypisania();
      wybranaTabela = null;
      sygnaturaReczna = null; wyborListyAutomatyczny = false;
      element("faktyczna").value = "";
      ostatnieWklejenie = null;
      element("oryginal-listy").value = "";
      element("szczegoly-wklejenia").hidden = true;
      osobyImportu = [];
      podsumowanieImportu = asystent.podsumujOcenyImportu([]);
      if (!importTrwa) stanImportu = { stan: "bezczynny", wykonane: 0, razem: 0 };
      bledyImportu = [];
      przyciskiImportu = [];
      przyciskAutomatyczny = null;
      tekstImportu = "";
      trybImportu = "";
      element("przycisk-dodaj").replaceChildren();
      element("podglad-importu").replaceChildren();
      element("akcje-uczestnikow").hidden = true;
      komunikat("CRM_VIEW_CHANGED", "Zmieniono widok CRM. Wskaż tabelę uczestników.");
    }
    const naglowki = [...document.querySelectorAll("h1, h2")].filter(asystent.widoczny);
    const widok = naglowki.length === 1 ? naglowki[0].textContent.trim().slice(0, 100) : "Widok CRM — wybierz tabelę lub formularz";
    if (element("widok").textContent !== widok) element("widok").textContent = widok;
    if (widok !== ostatniWidok) { loguj("Zmiana widoku", { naglowki: naglowki.length }); ostatniWidok = widok; }
    odswiezTabele();
    const rozpoznana = asystent.rozpoznajTabeleDodajWielu(tabele);
    const listy = tabele.filter(opis => opis.uczestnicy);
    if (wyborListyAutomatyczny && (listy.length !== 1 || listy[0].tabela !== wybranaTabela)) {
      wybranaTabela = null; wyborListyAutomatyczny = false;
      element("tabela").value = ""; element("kolumny").hidden = true; element("lista-crm").replaceChildren();
    }
    if (tabelaAutomatyczna && rozpoznana?.tabela !== tabelaAutomatyczna) {
      wybranaTabela = null; tabelaAutomatyczna = null; wyczyscWynik();
      element("tabela").value = ""; element("kolumny").hidden = true;
    }
    if (przyciskAutomatyczny && (rozpoznana?.tabela !== wybranaTabela || asystent.rozpoznajPrzyciskDodaj(wybranaTabela) !== przyciskAutomatyczny)) {
      przyciskiImportu = []; element("przycisk-dodaj").replaceChildren(); przyciskAutomatyczny = null;
      dodajOpcje(element("przycisk-dodaj"), "", "Wybierz sprawdzony przycisk");
    }
    if (!wybranaTabela) {
      const automatyczna = rozpoznana || (!sygnaturaReczna && listy.length === 1 ? listy[0] : null);
      const indeks = tabele.indexOf(automatyczna);
      if (indeks >= 0) { element("tabela").value = String(indeks); wybierzTabele(); tabelaAutomatyczna = rozpoznana?.tabela || null; wyborListyAutomatyczny = !rozpoznana; }
    }
    if (wybranaTabela && rozpoznana?.tabela === wybranaTabela) {
      const przycisk = asystent.rozpoznajPrzyciskDodaj(wybranaTabela);
      if (przycisk && !przyciskiImportu.length) {
        przyciskAutomatyczny = przycisk;
        przyciskiImportu = [przycisk]; element("przycisk-dodaj").replaceChildren();
        dodajOpcje(element("przycisk-dodaj"), "", "Wybierz sprawdzony przycisk");
        dodajOpcje(element("przycisk-dodaj"), 0, "Dodaj — rozpoznany w formularzu"); element("przycisk-dodaj").value = "0";
      }
    }
    asystent.odswiezPasekDrukow();
    if (porownanieAktywne) {
      try {
        const osoby = pobierzUczestnikow();
        if (podpisUczestnikow(osoby) !== podpisWyniku || osoby.some(osoba => !klasy.some(klasa => osoba.element.classList.contains(klasa)))) {
          wyczyscWynik();
          element("lista-crm").replaceChildren();
          komunikat("COMPARISON_INVALIDATED", "Lista CRM zmieniła się. Wykonaj porównanie ponownie.");
        }
      } catch { wyczyscWynik(); komunikat("CRM_TABLE_CHANGED", "Tabela uczestników zmieniła się. Wybierz ją ponownie."); }
    }
    odswiezOdczyt();
    sygnaturaWartosciTabeli = odczytajWartosciTabeli();
    const nawigacja = asystent.znajdzNawigacje();
    const podpisNawigacji = JSON.stringify(nawigacja.map(cel => [cel.etykieta, cel.odnosnik?.href, cel.liczba]));
    if (podpisNawigacji === sygnaturaNawigacji) return;
    sygnaturaNawigacji = podpisNawigacji;
    element("nawigacja").replaceChildren();
    nawigacja.forEach(cel => {
      if (cel.odnosnik) {
        const odnosnik = dodajTekst(element("nawigacja"), "a", cel.etykieta);
        odnosnik.href = cel.odnosnik.href;
      } else dodajTekst(element("nawigacja"), "p", `${cel.etykieta}: ${cel.liczba ? "kilka odnośników — brak jednoznacznego celu" : "brak potwierdzonego odnośnika w tym widoku"}`, "pomoc");
    });
  }

  element("zwin").addEventListener("click", () => { ustawZwiniecie(true); void zapisz("asystentUstawienia", ustawienia); element("rozwin").focus(); });
  naglowek.addEventListener("click", zdarzenie => {
    if (zdarzenie.target.closest("button")) return;
    ustawZwiniecie(true); void zapisz("asystentUstawienia", ustawienia); element("rozwin").focus();
  });
  element("rozwin").addEventListener("click", () => { ustawZwiniecie(false); void zapisz("asystentUstawienia", ustawienia); element("zwin").focus(); });
  element("diagnostyka").addEventListener("change", () => { ustawienia.diagnostyka = element("diagnostyka").checked; void zapisz("asystentUstawienia", ustawienia); });
  element("tabela").addEventListener("change", wybierzTabele);
  ["nazwa", "nazwisko"].forEach(nazwa => element(nazwa).addEventListener("change", odswiezOdczyt));
  ["nazwa", "nazwisko", "faktyczna"].forEach(nazwa => element(nazwa).addEventListener("input", () => { wyczyscWynik(); element("lista-crm").replaceChildren(); }));
  for (const nazwa of ["faktyczna", "kolejnosc"]) element(nazwa).addEventListener("input", () => {
    if (nazwa === "faktyczna" && ostatnieWklejenie) {
      ostatnieWklejenie = { ...ostatnieWklejenie, wynikCalosci: null, oczyszczona: false };
      element("status-wklejenia").textContent = "Tekst zmieniono — uruchom analizę ponownie. Oryginał dostępny poniżej.";
      element("cofnij-czyszczenie").disabled = true;
    }
    if (nazwa === "kolejnosc") void zapisz("asystentKolejnoscUczestnikow", element("kolejnosc").value);
    element("akcje-uczestnikow").hidden = true;
    element("podglad-importu").replaceChildren();
    podsumowanieImportu = asystent.podsumujOcenyImportu([]);
    if (!importTrwa) stanImportu = { stan: "bezczynny", wykonane: 0, razem: 0 };
    wyczyscWynik();
  });
  element("porownaj").addEventListener("click", porownaj);
  element("wyczysc").addEventListener("click", () => { wyczyscWynik(); komunikat("COMPARISON_CLEARED", "Usunięto wynik i podświetlenia."); });
  element("odczytaj").addEventListener("click", () => {
    odswiezOdczyt();
  });
  element("parsuj").addEventListener("click", async () => {
    const wynik = asystent.parsujZgloszenie(element("wiadomosc").value);
    daneZgloszenia = wynik.dane;
    uniewaznijPrzypisania();
    pokazDane();
    const czas = Date.now();
    await zapisz("asystentDane", { czas, dane: daneZgloszenia });
    ustawWygasanie(czas);
    komunikat(wynik.bledy.length ? "APPLICATION_REVIEW_REQUIRED" : "APPLICATION_PARSED", `Rozpoznano ${Object.keys(daneZgloszenia).length} pól.${wynik.bledy.length ? " " + wynik.bledy.map(blad => `Wiersz ${blad.wiersz}: ${blad.powod}`).join(" ") : ""}`);
  });
  element("usun-dane").addEventListener("click", () => { void usunDane(); komunikat("WORK_DATA_CLEARED", "Usunięto dane robocze zgłoszenia."); });
  element("przygotuj").addEventListener("click", przygotujPrzypisania);
  element("zakres").addEventListener("change", uniewaznijPrzypisania);
  element("wypelnij").addEventListener("click", wypelnij);
  element("usun-historie").addEventListener("click", () => { historia = []; pokazHistorie(); void zapisz("asystentHistoria", []); });

  async function uruchom() {
    const wynikStylow = await chrome.runtime.sendMessage({ kanal: "asystent-panel", typ: "style" });
    if (!wynikStylow?.styl) throw new Error("Nie można wczytać lokalnych stylów Asystenta. Przeładuj rozszerzenie.");
    styl.textContent = wynikStylow.styl;
    try {
      const zapis = await chrome.storage.local.get(["asystentUstawienia", "asystentHistoria", "asystentDane", "asystentDomyslneUczestnika", "asystentOczekujacyImport", "asystentKolejnoscUczestnikow"]);
      if (["auto", "imie-nazwisko", "nazwisko-imie"].includes(zapis.asystentKolejnoscUczestnikow)) element("kolejnosc").value = zapis.asystentKolejnoscUczestnikow;
      const domyslne = asystent.domyslneUczestnika(zapis.asystentDomyslneUczestnika);
      for (const [identyfikator, klucz] of [["domyslna-rola", "rola"], ["domyslny-telefon", "telefon"], ["domyslny-telefon2", "telefon2"], ["domyslny-email", "email"]]) {
        if (typeof domyslne[klucz] === "string") element(identyfikator).value = domyslne[klucz];
      }
      const oczekujacy = zapis.asystentOczekujacyImport;
      if (oczekujacy && Number.isFinite(oczekujacy.czas) && oczekujacy.czas <= Date.now() && Date.now() - oczekujacy.czas < 2 * 60 * 60 * 1000 &&
          Array.isArray(oczekujacy.osoby) && oczekujacy.osoby.length <= 500 && oczekujacy.osoby.every(osoba => typeof osoba.nazwa === "string" && typeof osoba.wejscie === "string") &&
          ["auto", "imie-nazwisko", "nazwisko-imie"].includes(oczekujacy.kolejnosc)) {
        oczekujacyImport = oczekujacy; pokazOczekujacyImport();
        zegarImportu = setTimeout(() => { void usunOczekujacyImport(); }, 2 * 60 * 60 * 1000 - (Date.now() - oczekujacy.czas));
      } else if (oczekujacy) await chrome.storage.local.remove("asystentOczekujacyImport");
      ustawienia = { ...zapis.asystentUstawienia, zwiniety: zapis.asystentUstawienia?.zwiniety === true, diagnostyka: zapis.asystentUstawienia?.diagnostyka === true, trybDiagnostyczny: zapis.asystentUstawienia?.trybDiagnostyczny === true, domyslneSzablonySemper: zapis.asystentUstawienia?.domyslneSzablonySemper !== false };
      ustawienia.trybInterfejsu ??= ustawienia.trybDiagnostyczny || ustawienia.diagnostyka ? "zaawansowany" : "standardowy";
      ustawSkale(ustawienia.skalaPaneluPlywajacego);
      element("wskazowka-konfiguracji").hidden = ustawienia.konfiguracjaZakonczona !== false;
      ustawienia.trybPanelu = zapis.asystentUstawienia?.trybPanelu === "boczny" ? "boczny" : "plywajacy";
      const pozycja = zapis.asystentUstawienia?.pozycjaPanelu;
      const rozmiar = zapis.asystentUstawienia?.rozmiarPanelu;
      if (Number.isFinite(rozmiar?.szerokosc) && rozmiar.szerokosc > 0 && Number.isFinite(rozmiar?.wysokosc) && rozmiar.wysokosc > 0) {
        ustawienia.rozmiarPanelu = { szerokosc: rozmiar.szerokosc, wysokosc: rozmiar.wysokosc };
      }
      if (Number.isFinite(pozycja?.x) && Number.isFinite(pozycja?.y)) {
        ustawienia.pozycjaPanelu = { x: pozycja.x, y: pozycja.y };
        gospodarz.classList.add("ustawiony");
      }
      historia = Array.isArray(zapis.asystentHistoria) ? zapis.asystentHistoria.filter(wpis => ["Porównanie uczestników", "Uzupełnienie pól", "Import uczestników"].includes(wpis.typ) && Number.isInteger(wpis.liczba) && Number.isFinite(Date.parse(wpis.data))).slice(0, 50) : [];
      const robocze = zapis.asystentDane;
      if (robocze && Number.isFinite(robocze.czas) && robocze.czas <= Date.now() && Date.now() - robocze.czas < 2 * 60 * 60 * 1000 && robocze.dane && typeof robocze.dane === "object") {
        asystent.polaZgloszenia.forEach(pole => {
          if (typeof robocze.dane[pole.klucz] === "string") {
            try { daneZgloszenia[pole.klucz] = asystent.normalizujWartosc(robocze.dane[pole.klucz], pole.typ); } catch { /* Odrzucamy uszkodzony zapis pola. */ }
          }
        });
        ustawWygasanie(robocze.czas);
      } else if (robocze) await chrome.storage.local.remove("asystentDane");
    } catch { ustawienia.domyslneSzablonySemper = false; komunikat("STORAGE_FAILED", "Pamięć rozszerzenia jest niedostępna. Panel działa bez zapisanych ustawień."); }
    przekazSzablonySemper();
    ustawTrybPanelu(ustawienia.trybPanelu || "plywajacy");
    ustawZwiniecie(ustawienia.zwiniety);
    element("diagnostyka").checked = ustawienia.diagnostyka;
    ustawInterfejs();
    pokazHistorie();
    pokazDane();
    odswiezWidok();
    if (!element("alert").hasAttribute("data-status-kod")) statusOperacji(wybranaTabela ? "CRM_FORM_RECOGNIZED" : tabele.length ? "CRM_READ_FAILED" : "CRM_TABLE_NOT_FOUND");
    skorygujPozycje();
    const obserwatorRozmiaru = new ResizeObserver(skorygujPozycje);
    obserwatorRozmiaru.observe(gospodarz);
    const obserwator = new MutationObserver(zmiany => {
      asystent.sprawdzOczekiwaniaWierszy();
      const istotne = zmiany.some(zmiana => {
        if (zmiana.target === gospodarz || gospodarz.contains(zmiana.target)) return false;
        if (zmiana.type === "attributes" && zmiana.attributeName === "class") {
          const oczysc = tekst => (tekst ?? "").split(/\s+/).filter(klasa => klasa && !klasa.startsWith("asystent-crm-")).sort().join(" ");
          if (oczysc(zmiana.oldValue) === oczysc(zmiana.target.getAttribute("class"))) return false;
        }
        const cel = zmiana.target.nodeType === Node.ELEMENT_NODE ? zmiana.target : zmiana.target.parentElement;
        return !!cel?.closest("table,form,h1,h2,h3,a,button,[role=tab]") ||
          [...zmiana.addedNodes, ...zmiana.removedNodes].some(wezel => wezel.nodeType === Node.ELEMENT_NODE &&
            (wezel.matches("table,form,h1,h2,h3,a,button") || wezel.querySelector("table,form,h1,h2,h3,a,button"))) ||
          (zmiana.type === "attributes" && !!cel?.querySelector("table"));
      });
      if (istotne) stanObserwatora.liczbaPartii++;
      if (istotne) {
        clearTimeout(terminOdswiezenia);
        terminOdswiezenia = setTimeout(() => { terminOdswiezenia = undefined; odswiezWidok(); }, 300);
      }
    });
    const opcjeObserwatora = { childList: true, subtree: true, characterData: true, attributes: true, attributeOldValue: true, attributeFilter: ["class", "style", "value", "hidden", "href", "id", "name", "aria-label", "aria-hidden", "colspan", "rowspan", "aria-selected"] };
    obserwator.observe(document.body, opcjeObserwatora);
    window.addEventListener("pagehide", () => { obserwator.disconnect(); obserwatorRozmiaru.disconnect(); clearTimeout(terminOdswiezenia); terminOdswiezenia = undefined; stanObserwatora.aktywny = false; });
    window.addEventListener("pageshow", zdarzenie => {
      if (!zdarzenie.persisted) return;
      obserwator.observe(document.body, opcjeObserwatora); obserwatorRozmiaru.observe(gospodarz);
      stanObserwatora.aktywny = true; odswiezWidok();
    });
    stanObserwatora.aktywny = true;
    // Zmiany wartości pól nie zawsze generują mutację DOM.
    for (const rodzaj of ["input", "change"]) document.addEventListener(rodzaj, zdarzenie => {
      if (!wybranaTabela?.contains(zdarzenie.target)) return;
      element("lista-crm").replaceChildren();
      if (porownanieAktywne) { wyczyscWynik(); komunikat("COMPARISON_INVALIDATED", "Zmieniono dane uczestnika. Wykonaj porównanie ponownie."); }
      clearTimeout(terminOdswiezenia);
      terminOdswiezenia = setTimeout(() => { terminOdswiezenia = undefined; odswiezWidok(); }, 300);
    });
    setInterval(() => { if (location.href !== ostatniAdres || !gospodarz.isConnected) odswiezWidok(); }, 1000);
  }
  // Oba widoki korzystają z tej samej instancji operacji i jej stanu w karcie CRM.
  asystent.widokPanelu = { cien, odswiez: odswiezWidok, przygotujMigawke, trwa: () => importTrwa, ustawTryb: ustawTrybPanelu,
    stanTechniczny: pobierzStanTechniczny, podsumowanie: () => ({ ...podsumowanieImportu }),
    polaczenie: aktywne => { ostatniePolaczenie = aktywne ? Date.now() : 0; } };
  asystent.gotowoscPanelu = uruchom();
  chrome.storage.onChanged?.addListener((zmiany, obszar) => {
    if (obszar !== "local" || !zmiany.asystentUstawienia?.newValue) return;
    void asystent.gotowoscPanelu.then(() => {
      const skalaBiezacegoPanelu = ustawienia.skalaPaneluPlywajacego;
      ustawienia = { ...ustawienia, ...zmiany.asystentUstawienia.newValue };
      ustawienia.skalaPaneluPlywajacego = skalaBiezacegoPanelu;
      ustawInterfejs();
      przekazSzablonySemper();
      element("diagnostyka").checked = ustawienia.diagnostyka === true;
      element("wskazowka-konfiguracji").hidden = ustawienia.konfiguracjaZakonczona !== false;
    });
  });
})();
