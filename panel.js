(() => {
  "use strict";
  const asystent = globalThis.AsystentCRM;
  if (asystent.uruchomiony) return;
  asystent.uruchomiony = true;

  const gospodarz = document.createElement("aside");
  gospodarz.id = "asystent-crm-panel";
  const cien = gospodarz.attachShadow({ mode: "open" });
  cien.innerHTML = `
    <style>
      :host { all: initial !important; position: fixed !important; right: 10px !important; top: 12px !important; width: var(--szerokosc-panelu, min(370px, calc(100vw - 20px))) !important; height: var(--wysokosc-panelu, min(680px, calc(100vh - 24px))) !important; z-index: 2147483646 !important; pointer-events: none !important; color-scheme: light !important; }
      * { box-sizing: border-box; }
      [hidden] { display: none !important; }
      .panel, .uchwyt { pointer-events: auto; font: 14px/1.45 Arial, sans-serif; color: #20382c; }
      .panel { height: 100%; display: flex; flex-direction: column; background: #fff; border: 1px solid #b8cbbc; border-radius: 12px; box-shadow: 0 8px 32px #173e2633; overflow: hidden; transform-origin: right top; transition: transform 240ms ease-out, opacity 240ms ease-out, visibility 0s; }
      header { padding: 14px; background: #246a42; color: white; border-radius: 11px 11px 0 0; display: flex; align-items: center; gap: 10px; }
      header strong { flex: 1; font-size: 17px; }
      header button { background: #fff; color: #246a42; }
      .tresc { padding: 14px; overflow-y: auto; overflow-x: hidden; overflow-wrap: anywhere; overscroll-behavior: contain; }
      h2 { font-size: 16px; margin: 0 0 12px; }
      p { margin: 8px 0; }
      section, details { border-top: 1px solid #dce7df; padding: 14px 0; }
      summary { cursor: pointer; font-weight: bold; }
      label { display: block; margin: 10px 0 4px; }
      textarea, select, input[type=text] { display: block; width: 100%; border: 1px solid #a6b9ac; border-radius: 6px; padding: 8px; background: white; color: #20382c; font: inherit; }
      textarea { resize: vertical; min-height: 105px; max-height: 40vh; }
      button, .uchwyt { border: 1px solid #246a42; border-radius: 6px; padding: 8px 10px; background: #246a42; color: #fff; cursor: pointer; font: inherit; }
      button { margin: 8px 5px 0 0; }
      button:disabled { opacity: .5; cursor: default; }
      button.drugi { background: white; color: #246a42; }
      button:focus-visible, textarea:focus-visible, select:focus-visible, summary:focus-visible { outline: 3px solid #c17c12; outline-offset: 2px; }
      .uchwyt { position: absolute; right: 0; top: 0; }
      .pomoc { font-size: 12px; color: #506458; }
      #alert { padding: 10px; background: #eef6f0; border-left: 3px solid #246a42; overflow-wrap: anywhere; }
      #alert.blad { background: #fff0df; border-color: #ba730d; }
      ul { margin: 8px 0; padding-left: 20px; }
      li { margin: 5px 0; overflow-wrap: anywhere; }
      .zgodny { color: #246a42; } .weryfikacja { color: #865300; } .brak { color: #a52a2a; }
      a { color: #246a42; display: block; margin: 8px 0; }
      .przypisanie { margin-top: 12px; padding: 8px; background: #f1f6f2; border-radius: 6px; overflow-wrap: anywhere; }
      .przypisanie label { margin: 0; }
      header, .uchwyt { cursor: grab; user-select: none; touch-action: none; }
      :host(.przesuwany) header, :host(.przesuwany) .uchwyt { cursor: grabbing; }
      :host(.ustawiony) { left: var(--pozycja-x, 10px) !important; top: var(--pozycja-y, 10px) !important; right: auto !important; }
      :host(.zwiniety) .panel { transform: scaleX(0); opacity: 0; visibility: hidden; pointer-events: none; transition: transform 240ms ease-out, opacity 240ms ease-out, visibility 0s 240ms; }
      :host(.zwiniety) .tresc { overflow: hidden; }
      .uchwyt { margin: 0; }
      @media (prefers-reduced-motion: reduce) { .panel, :host(.zwiniety) .panel { transition: none; } }
      button:hover:not(:disabled) { background: #174e30; color: white; }
      .szeroki { width: 100%; margin-right: 0; }
      .segmenty { display: flex; gap: 4px; }
      .segmenty button[aria-pressed=true] { background: #174e30; color: white; }
      #status-drukow { white-space: pre-line; }
      header { flex-shrink: 0; }
      .tresc { min-height: 0; }
      .rozmiar { position: absolute; pointer-events: auto; touch-action: none; user-select: none; z-index: 2; }
      .rozmiar[data-kierunek=N], .rozmiar[data-kierunek=S] { height: 6px; left: 12px; right: 12px; cursor: ns-resize; }
      .rozmiar[data-kierunek=E], .rozmiar[data-kierunek=W] { width: 6px; top: 12px; bottom: 12px; cursor: ew-resize; }
      .rozmiar[data-kierunek=N], .rozmiar[data-kierunek=NE], .rozmiar[data-kierunek=NW] { top: 0; }
      .rozmiar[data-kierunek=S], .rozmiar[data-kierunek=SE], .rozmiar[data-kierunek=SW] { bottom: 0; }
      .rozmiar[data-kierunek=E], .rozmiar[data-kierunek=NE], .rozmiar[data-kierunek=SE] { right: 0; }
      .rozmiar[data-kierunek=W], .rozmiar[data-kierunek=NW], .rozmiar[data-kierunek=SW] { left: 0; }
      .rozmiar[data-kierunek=NW], .rozmiar[data-kierunek=SE] { width: 12px; height: 12px; cursor: nwse-resize; }
      .rozmiar[data-kierunek=NE], .rozmiar[data-kierunek=SW] { width: 12px; height: 12px; cursor: nesw-resize; }
      .rozmiar[data-kierunek=SE] { background: repeating-linear-gradient(135deg, transparent 0 3px, #72967d 3px 4px, transparent 4px 6px); clip-path: polygon(100% 0, 100% 100%, 0 100%); }
      :host(.zwiniety) .rozmiar { display: none; }
      .przewijanie-tabeli { width: 100%; overflow-x: auto; }
      #podglad-importu table { width: 100%; min-width: 620px; table-layout: fixed; border-collapse: collapse; }
      #podglad-importu th, #podglad-importu td { padding: 5px 4px; text-align: left; vertical-align: top; overflow-wrap: anywhere; }
      #podglad-importu th:nth-child(1) { width: 2.5em; }
      #podglad-importu th:nth-child(2) { width: 2.5em; }
      #podglad-importu th:nth-child(2), #podglad-importu td:nth-child(2) { text-align: center; }
      #podglad-importu th:nth-child(3), #podglad-importu th:nth-child(4), #podglad-importu th:nth-child(5) { width: calc((100% - 17em) / 3); }
      #podglad-importu th:nth-child(6), #podglad-importu th:nth-child(7) { width: 6em; }
      #podglad-importu input { width: 100%; min-width: 0; font: inherit; }
      #podglad-importu input.edycja-uczestnika { padding: 2px; border: 1px solid transparent; border-radius: 3px; background: transparent; color: inherit; }
      #podglad-importu input.edycja-uczestnika:hover { border-color: #a6b9ac; }
      #podglad-importu input.edycja-uczestnika:focus { outline: 2px solid #246a42; background: #eef6f0; }
      #podglad-importu button { max-width: 100%; margin: 3px 3px 0 0; padding: 4px; white-space: normal; overflow-wrap: anywhere; }
      #podglad-importu button.zamiana-nazwy { width: 1.9em; height: 1.9em; margin: 0; padding: 0; line-height: 1; }
    </style>
    <button class="uchwyt" id="rozwin" hidden aria-label="Rozwiń Asystenta CRM">ASYSTENT CRM ‹</button>
    <div class="panel" id="panel">
      <header><strong>ASYSTENT CRM</strong><button id="zwin" aria-label="Zwiń Asystenta CRM">›</button></header>
      <div class="tresc">
        <p id="widok"></p>
        <button id="pusty-uczestnik" hidden>Wstaw pustego uczestnika</button>
        <p id="alert" role="status" aria-live="polite">Wskaż tabelę uczestników, aby rozpocząć.</p>
        <details><summary>Nawigacja CRM</summary><div id="nawigacja"></div></details>
        <details id="dokumenty"><summary>Diagnostyka i przypisanie druków CRM</summary>
          <p id="status-drukow" role="status" aria-live="polite">Przypisz sprawdzone akcje bieżącego widoku CRM poniżej.</p>
          <details><summary>Przypisanie istniejących akcji CRM</summary>
            <p class="pomoc">Wskaż wszystkie kontrolki rzeczywistego paska bezpośrednio pod tabelą uczestników. Po pełnym przypisaniu zastąpią je proxy wywołujące oryginały. GÓRA/DÓŁ przypisuj tylko po sprawdzeniu dokumentu. Bez pełnego rozpoznania pozostaje stary pasek.</p>
            <button id="odswiez-akcje" class="drugi">Odczytaj kontrolki strony</button><div id="przypisania-drukow"></div>
          </details>
        </details>
        <section>
          <h2>UCZESTNICY</h2>
          <details id="ustawienia-uczestnikow"><summary>Tabela i kolumny CRM</summary>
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
          <label for="kolejnosc">Kolejność danych</label><select id="kolejnosc"><option value="auto">AUTO</option><option value="imie-nazwisko">IMIĘ → NAZWISKO</option><option value="nazwisko-imie">NAZWISKO → IMIĘ</option></select>
          <button id="analizuj-liste">Analizuj</button>
          <button id="przygotuj-import">Dodaj uczestników hurtowo</button>
          <p id="oczekujacy-status" hidden></p><button id="kontynuuj-import" hidden>Kontynuuj</button><button id="usun-import" hidden>Anuluj oczekujący import</button>
          <div id="akcje-uczestnikow" hidden>
          <button id="zamien-wszystkie" class="drugi">⇄ Zamień Imię/Nazwisko we wszystkich</button>
          <div id="podglad-importu"></div>
          <details><summary>Ustawienia dodawania uczestników</summary>
            <p>Domyślne dane nowych uczestników</p>
            <p class="pomoc">Wskaż sprawdzony przycisk CRM „Dodaj” dotyczący wybranej tabeli. Import obejmuje widoczne wiersze; sprawdź filtry i paginację.</p>
            <button id="odczytaj-dodaj" class="drugi">Odczytaj przyciski Dodaj</button>
            <label for="przycisk-dodaj">Potwierdzony przycisk CRM</label><select id="przycisk-dodaj"></select>
            <label for="domyslna-rola">Stan/rola</label><input type="text" id="domyslna-rola" value="pracownik">
            <label for="domyslny-telefon">Telefon</label><input type="text" id="domyslny-telefon" value="111111111">
            <label for="domyslny-telefon2">Telefon 2</label><input type="text" id="domyslny-telefon2" value="111111111">
            <label for="domyslny-email">E-mail zastępczy</label><input type="text" id="domyslny-email" value="test@test.pl">
          </details>
          <button id="dodaj-hurtowo">Dodaj uczestników</button><button id="dodaj-brakujacych" hidden>Dodaj tylko brakujących</button><button id="ponow-import" hidden>Ponów import</button>
          <p id="postep-importu" role="status" aria-live="polite"></p><button id="anuluj-import" hidden>Anuluj</button>
          <p class="pomoc">Porównanie obejmuje tylko wczytane, widoczne wiersze. Sprawdź filtry i paginację CRM. Imiona i nazwiska wieloczłonowe wpisz w jednym wierszu. E-mail może być w osobnej kolumnie.</p>
          <button id="porownaj">Porównaj z CRM</button><button id="wyczysc" class="drugi">Wyczyść wynik</button>
          <div id="wynik" aria-live="polite"></div>
          </div>
        </section>
        <details id="importer"><summary>Zgłoszenie z wiadomości e-mail</summary>
          <p class="pomoc">Rozpoznawane są jawne pary „Pole: wartość”. Dla miasta, telefonu i e-maila podaj sekcję: Dane szkolenia, Dane osoby lub Dane firmy/faktury. Format historycznych maili wymaga weryfikacji.</p>
          <label for="wiadomosc">Treść zgłoszenia</label><textarea id="wiadomosc" spellcheck="false"></textarea>
          <button id="parsuj">Odczytaj dane</button><button id="usun-dane" class="drugi">Usuń dane robocze</button>
          <p class="pomoc">Rozpoznane dane wygasają po 2 godzinach i są usuwane w otwartym panelu lub przy kolejnym uruchomieniu. Surowa wiadomość i lista faktyczna pozostają tylko w pamięci tej strony.</p>
          <div id="dane"></div>
          <label for="zakres">Zakres uzupełnienia</label><select id="zakres"><option value="klient">Klient</option><option value="zgloszenie">Karta zgłoszenia</option></select>
          <button id="przygotuj" class="drugi">Przygotuj przypisanie pól</button>
          <div id="przypisania"></div><button id="wypelnij" hidden>Uzupełnij wskazane pola</button>
        </details>
        <section id="sekcja-diagnostyki" hidden><h2>Diagnostyka CRM</h2>
          <p class="pomoc">Raport struktury bez wartości pól. Nieznane teksty i identyfikatory są redagowane. Raport jest migawką; po zmianach strony przeanalizuj widok ponownie.</p>
          <button id="analizuj">Analizuj bieżący widok</button><button id="kopiuj-raport" class="drugi" disabled>Kopiuj raport diagnostyczny</button>
          <p id="status-diagnostyki" role="status"></p>
          <label for="raport-diagnostyczny">Raport JSON (możesz zaznaczyć i skopiować ręcznie)</label><textarea id="raport-diagnostyczny" readonly></textarea>
        </section>
        <details><summary>Historia i ustawienia</summary>
          <label for="szablony-semper">Domyślne szablony Semper</label>
          <select id="szablony-semper"><option value="on">ON</option><option value="off">OFF</option></select>
          <label><input id="tryb-diagnostyczny" type="checkbox"> Tryb diagnostyczny</label>
          <label><input id="diagnostyka" type="checkbox"> Logowanie diagnostyczne</label>
          <p class="pomoc">Logi nie zawierają nazwisk ani treści wiadomości. Historia przechowuje tylko daty i liczby, maksymalnie 50 operacji.</p>
          <div id="historia"></div><button id="usun-historie" class="drugi">Wyczyść historię</button>
        </details>
      </div>
    </div>`;
  const element = identyfikator => cien.getElementById(identyfikator);
  asystent.uruchomDokumenty(cien);
  let ustawienia = { zwiniety: false, diagnostyka: false, domyslneSzablonySemper: true };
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
    if (!gospodarz.isConnected) return;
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
  let tabelaAutomatyczna = null;
  let podpisKolumn = "";
  let daneZgloszenia = {};
  let przypisania = [];
  let podpisWyniku = "";
  let ostatniAdres = location.href;
  let ostatniWidok = "";
  let terminOdswiezenia;
  let terminDanych;
  let porownanieAktywne = false;
  const klasy = ["asystent-crm-zgodny", "asystent-crm-weryfikacja", "asystent-crm-brak"];
  const ostatnieLogi = new Map();

  function loguj(zdarzenie, szczegoly = {}, poziom = "DEBUG") {
    if (!ustawienia.diagnostyka) return;
    const klucz = poziom + zdarzenie;
    if (Date.now() - (ostatnieLogi.get(klucz) ?? 0) < 2000) return;
    ostatnieLogi.set(klucz, Date.now());
    const metoda = { DEBUG: "debug", INFO: "info", WARN: "warn", ERROR: "error" }[poziom] || "debug";
    console[metoda]("[Asystent CRM][" + poziom + "]", zdarzenie, szczegoly);
  }
  function ustawDiagnostyke() {
    element("sekcja-diagnostyki").hidden = !ustawienia.trybDiagnostyczny;
    element("tryb-diagnostyczny").checked = ustawienia.trybDiagnostyczny === true;
    element("raport-diagnostyczny").value = "";
    element("kopiuj-raport").disabled = true;
    element("status-diagnostyki").textContent = "Kliknij Analizuj bieżący widok po załadowaniu danych CRM.";
  }
  element("tryb-diagnostyczny").addEventListener("change", () => {
    ustawienia.trybDiagnostyczny = element("tryb-diagnostyczny").checked;
    ustawDiagnostyke();
    void zapisz("asystentUstawienia", ustawienia);
  });
  element("analizuj").addEventListener("click", () => {
    if (!ustawienia.trybDiagnostyczny) return;
    try {
      const raport = asystent.generujRaport(document, location.href, stanObserwatora);
      element("raport-diagnostyczny").value = JSON.stringify(raport, null, 2);
      element("kopiuj-raport").disabled = false;
      element("status-diagnostyki").textContent = "Widok: " + raport.widok + " · pathname: " + raport.pathname + " · tabele: " + raport.liczbaTabel + " · formularze: " + raport.formularze.length + " · kontrolki: " + raport.kontrolki.length + " · MutationObserver: " + (raport.obserwator.aktywny ? "aktywny" : "nieaktywny") + ". Nagłówki i struktura są w raporcie poniżej.";
      loguj("Wygenerowano raport", { tabele: raport.liczbaTabel }, "INFO");
    } catch {
      element("raport-diagnostyczny").value = "";
      element("kopiuj-raport").disabled = true;
      element("status-diagnostyki").textContent = "Nie udało się przeanalizować widoku.";
      loguj("Błąd generatora raportu", {}, "ERROR");
    }
  });
  element("kopiuj-raport").addEventListener("click", async () => {
    if (!ustawienia.trybDiagnostyczny || !element("raport-diagnostyczny").value) return;
    try {
      await navigator.clipboard.writeText(element("raport-diagnostyczny").value);
      element("status-diagnostyki").textContent = "Skopiowano raport. Przed przekazaniem sprawdź jego treść.";
    } catch {
      element("raport-diagnostyczny").focus(); element("raport-diagnostyczny").select();
      element("status-diagnostyki").textContent = "Schowek jest niedostępny. Naciśnij Ctrl+C, aby skopiować zaznaczony raport.";
      loguj("Schowek niedostępny", {}, "WARN");
    }
  });
  function komunikat(tekst, blad = false) {
    element("alert").textContent = tekst;
    element("alert").classList.toggle("blad", blad);
    if (blad) loguj("Operacja wstrzymana", {}, "WARN");
  }
  async function zapisz(klucz, wartosc) {
    try { await chrome.storage.local.set({ [klucz]: wartosc }); }
    catch { komunikat("Nie udało się zapisać danych lokalnych. Sprawdź stan rozszerzenia.", true); }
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
    element("tabela").replaceChildren();
    dodajOpcje(element("tabela"), "", tabele.length ? "Wybierz tabelę z listą uczestników" : "Nie znaleziono widocznej tabeli");
    tabele.forEach((opis, indeks) => dodajOpcje(element("tabela"), indeks, `Tabela ${indeks + 1} · ${opis.wiersze.length} wierszy · ${opis.kolumny.join(" / ").slice(0, 110)}`));
    const indeks = tabele.findIndex(opis => opis.tabela === wybranaTabela);
    if (indeks >= 0 && JSON.stringify(tabele[indeks].kolumny) === podpisKolumn) element("tabela").value = String(indeks);
    else {
      if (wybranaTabela) komunikat("Tabela lub jej kolumny zmieniły się. Wskaż je ponownie.", true);
      wybranaTabela = null;
      element("kolumny").hidden = true;
      element("lista-crm").replaceChildren();
    }
  }
  function wybierzTabele() {
    tabelaAutomatyczna = null;
    wyczyscWynik();
    element("lista-crm").replaceChildren();
    const opis = tabele[Number(element("tabela").value)];
    if (element("tabela").value === "" || !opis) { wybranaTabela = null; element("kolumny").hidden = true; return; }
    wybranaTabela = opis.tabela;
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
  let bledyImportu = [];
  let przyciskiImportu = [];
  let przyciskAutomatyczny = null;
  let importTrwa = false;
  let importAnulowany = false;
  let tekstImportu = "";
  let trybImportu = "";
  const wprowadzone = new WeakMap();
  let wznowienie = null;
  let oczekujacyImport = null;
  let zegarImportu;

  function pokazOczekujacyImport() {
    const dostepny = oczekujacyImport && Date.now() - oczekujacyImport.czas < 2 * 60 * 60 * 1000;
    for (const nazwa of ["oczekujacy-status", "kontynuuj-import", "usun-import"]) element(nazwa).hidden = !dostepny;
    if (dostepny) element("oczekujacy-status").textContent = `Masz oczekujący import ${oczekujacyImport.osoby.length} uczestników. Kontekst szkolenia niepotwierdzony — sprawdź właściwy termin przed kontynuacją.`;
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
    element("postep-importu").textContent = "Zachowano oczekujący import. Otwórz właściwy formularz uczestników i wybierz Kontynuuj.";
  }

  function kontekstImportu() {
    const opis = asystent.znajdzTabele().find(opis => opis.tabela === wybranaTabela);
    const imie = Number(element("nazwa").value);
    const nazwisko = Number(element("nazwisko").value);
    if (!opis || element("nazwa").value === "" || nazwisko < 0 || imie === nazwisko) throw new Error("Import wymaga wybranej tabeli i osobnych kolumn Imię oraz Nazwisko.");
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
    pojemnik.replaceChildren();
    let crm = [];
    try {
      crm = kontekstImportu().osoby;
      if (tabelaAutomatyczna === wybranaTabela) dodajTekst(pojemnik, "p", "Formularz CRM rozpoznany automatycznie ✓");
    } catch (blad) { dodajTekst(pojemnik, "p", blad.message); }
    const tabela = document.createElement("table");
    const naglowek = tabela.createTHead().insertRow();
    ["LP", "⇄", "Imię", "Nazwisko", "E-mail", "Status", "Akcje"].forEach(tekst => dodajTekst(naglowek, "th", tekst));
    const opisy = { gotowy: "✓ GOTOWY", istnieje: "= JUŻ ISTNIEJE W CRM", kolejnosc: "! Sprawdź Imię/Nazwisko", mozliwy: "≈ MOŻLIWE DOPASOWANIE", duplikat: "× DUPLIKAT", pomin: "POMINIĘTY" };
    opisy.bledny = "! SPRAWDŹ DANE";
    const oceny = asystent.ocenImport(osobyImportu, crm);
    const policz = stan => oceny.filter(wynik => wynik.stan === stan).length;
    dodajTekst(pojemnik, "p", `Rozpoznano: ${osobyImportu.length + bledyImportu.length} · Poprawne: ${oceny.filter(wynik => !["bledny", "kolejnosc"].includes(wynik.stan)).length} · Wymagają sprawdzenia: ${policz("bledny") + policz("kolejnosc") + policz("mozliwy") + bledyImportu.length} · Duplikaty: ${policz("duplikat")} · Już istnieją w CRM: ${policz("istnieje")} · Do dodania: ${policz("gotowy")}`);
    element("dodaj-hurtowo").textContent = `Dodaj ${policz("gotowy")} uczestników`;
    oceny.forEach(({ osoba, stan, kandydaci }, indeks) => {
      const wiersz = tabela.insertRow();
      [indeks + 1, "", osoba.firstName, osoba.lastName, osoba.email || "—", opisy[stan]].forEach(tekst => dodajTekst(wiersz, "td", tekst));
      const akcje = wiersz.insertCell();
      for (const [nazwa, kolumna] of [["firstName", 2], ["lastName", 3], ["email", 4]]) {
        const edytor = document.createElement("input"); edytor.value = osoba[nazwa]; edytor.disabled = importTrwa;
        edytor.className = "edycja-uczestnika";
        edytor.placeholder = "—";
        edytor.setAttribute("aria-label", ({ firstName: "Imię", lastName: "Nazwisko", email: "E-mail" })[nazwa] + " — rekord " + (indeks + 1));
        wiersz.cells[kolumna].replaceChildren(edytor);
        const zatwierdz = opoznij => {
          const wartosc = nazwa === "email" ? edytor.value.trim() : asystent.normalizujNazwe(edytor.value);
          if (wartosc === osoba[nazwa]) return;
          odswiezPoZmianieUczestnika(() => {
            osoba[nazwa] = wartosc;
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
        kontrolka.disabled = importTrwa;
        kontrolka.addEventListener("click", () => odswiezPoZmianieUczestnika(dzialanie));
        return kontrolka;
      };
      const zamiana = przycisk("⇄", () => asystent.zamienImieNazwisko(osoba), wiersz.cells[1]);
      zamiana.className = "zamiana-nazwy";
      zamiana.title = "Zamień imię i nazwisko";
      zamiana.setAttribute("aria-label", "Zamień imię i nazwisko uczestnika");
      if (stan === "kolejnosc") przycisk("Potwierdź kolejność", () => { osoba.kolejnoscPotwierdzona = true; asystent.aktualizujNazwy(osoba); });
      if (kandydaci.length && !["istnieje", "duplikat", "pomin"].includes(stan)) {
        dodajTekst(akcje, "p", `Możliwy istniejący uczestnik: ${kandydaci.join(", ")}`);
        przycisk("To ta sama osoba", () => { osoba.decyzja = "ta-sama"; });
        przycisk("Dodaj jako nową", () => { osoba.decyzja = "nowa"; });
      }
      przycisk("Pomiń", () => { osoba.decyzja = "pomin"; });
    });
    bledyImportu.forEach(blad => {
      const wiersz = tabela.insertRow();
      [blad.wiersz, "—", "—", "—", "—", `× BŁĘDNY REKORD: ${blad.powod}`, ""].forEach(tekst => dodajTekst(wiersz, "td", tekst));
      if (blad.wiersz > 0) {
        const pole = document.createElement("input"); pole.value = blad.wejscie ?? element("faktyczna").value.split(/\r?\n/)[blad.wiersz - 1] ?? ""; pole.disabled = importTrwa;
        pole.setAttribute("aria-label", "Popraw rekord " + blad.wiersz); wiersz.cells[6].append(pole);
        const popraw = dodajTekst(wiersz.cells[6], "button", "Sprawdź poprawkę"); popraw.disabled = importTrwa;
        popraw.addEventListener("click", () => {
          const wynik = asystent.parsujListe(pole.value);
          if (wynik.bledy.length || wynik.osoby.length !== 1) { komunikat("Wpisz jedną poprawną osobę.", true); return; }
          osobyImportu.push(asystent.rozwiazListe([{ ...wynik.osoby[0], wiersz: blad.wiersz }], trybImportu, crm)[0]);
          osobyImportu.sort((pierwsza, druga) => pierwsza.wiersz - druga.wiersz);
          bledyImportu = bledyImportu.filter(wpis => wpis !== blad); wyczyscWynik(); pokazPodgladImportu();
        });
        const pomin = dodajTekst(wiersz.cells[6], "button", "Wyklucz"); pomin.disabled = importTrwa;
        pomin.addEventListener("click", () => { bledyImportu = bledyImportu.filter(wpis => wpis !== blad); wyczyscWynik(); pokazPodgladImportu(); });
      }
    });
    const przewijanie = document.createElement("div");
    przewijanie.className = "przewijanie-tabeli";
    przewijanie.append(tabela);
    pojemnik.append(przewijanie);
  }

  function analizujListeImportu() {
    const wynik = asystent.parsujListe(element("faktyczna").value);
    tekstImportu = element("faktyczna").value;
    trybImportu = element("kolejnosc").value;
    let crm = [];
    try { crm = kontekstImportu().osoby; } catch { /* Podgląd wskaże brak kontekstu CRM. */ }
    osobyImportu = asystent.rozwiazListe(wynik.osoby, trybImportu, crm);
    bledyImportu = wynik.bledy;
    element("akcje-uczestnikow").hidden = false;
    pokazPodgladImportu();
  }

  async function importujUczestnikow() {
    if (importTrwa) return;
    let liczba = 0;
    let razem = 0;
    let bladImportu = false;
    let rozpoczal = false;
    try {
      if (tekstImportu !== element("faktyczna").value || trybImportu !== element("kolejnosc").value || !osobyImportu.length) throw new Error("Najpierw analizuj aktualną listę i sprawdź podgląd.");
      if (bledyImportu.some(blad => blad.wiersz === 0)) throw new Error("Przekroczono limit 500 osób.");
      if (wznowienie) {
        if (!wznowienie.osoba.kolejnoscPotwierdzona || wznowienie.osoba.orientacja === "AMBIGUOUS" ||
            wznowienie.nazwy !== JSON.stringify([wznowienie.osoba.firstName, wznowienie.osoba.lastName])) throw new Error("Imię/Nazwisko częściowego rekordu zostały zmienione. Sprawdź wiersz CRM przed wznowieniem.");
        if (wznowienie.tekst !== tekstImportu || wznowienie.tryb !== trybImportu) throw new Error("Najpierw dokończ lub ręcznie sprawdź poprzedni częściowy rekord. Lista wznowienia została zmieniona.");
        if (wznowienie.tabela !== wybranaTabela || wznowienie.adres !== location.href || wznowienie.pola.some(({ pole }) => !pole.isConnected)) throw new Error("Nie można wznowić: CRM wymienił formularz. Sprawdź częściowo wpisany rekord ręcznie.");
        // Uzupełniamy ten sam zarezerwowany wiersz, nigdy nie tworzymy drugiego dla tego rekordu.
        for (const przypisanie of wznowienie.pola) {
          if (przypisanie.pole.value !== przypisanie.wartosc && przypisanie.pole.value !== wznowienie.poczatkowe.get(przypisanie.pole)) throw new Error("Wiersz wznowienia został zmieniony ręcznie. Sprawdź dane.");
        }
        for (const { pole, wartosc } of wznowienie.pola) {
          if (pole.value !== wartosc) asystent.wpiszWartosc(pole, wartosc);
          if (!pole.isConnected || pole.value !== wartosc) throw new Error("CRM odrzucił wznowienie pola.");
        }
        wprowadzone.get(wznowienie.tabela).add(asystent.kluczNazwy(wznowienie.osoba.nazwa));
        liczba++; wznowienie = null; rozpoczal = true;
      }
      const kontekst = kontekstImportu();
      const tabela = kontekst.opis.tabela;
      const adres = location.href;
      const przycisk = asystent.rozpoznajPrzyciskDodaj(tabela) || (element("przycisk-dodaj").value !== "" ? przyciskiImportu[Number(element("przycisk-dodaj").value)] : null);
      const pamiec = wprowadzone.get(tabela) || new Set();
      wprowadzone.set(tabela, pamiec);
      const zatwierdzone = asystent.ocenImport(osobyImportu, kontekst.osoby).filter(wynik => wynik.stan === "gotowy" && !pamiec.has(asystent.kluczNazwy(wynik.osoba.nazwa)));
      razem = zatwierdzone.length + liczba;
      if (!razem) { element("postep-importu").textContent = "0 osób do dodania. Rozstrzygnij niepewne rekordy w podglądzie."; return; }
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
      rozpoczal = true;
      importAnulowany = false;
      const anulowano = () => importAnulowany || location.href !== adres || wybranaTabela !== tabela;
      ["przygotuj-import", "ponow-import", "kontynuuj-import", "analizuj-liste", "zamien-wszystkie", "dodaj-hurtowo", "dodaj-brakujacych", "porownaj", "faktyczna", "kolejnosc", "tabela", "nazwa", "nazwisko", "odczytaj-dodaj", "przycisk-dodaj"].forEach(nazwa => { element(nazwa).disabled = true; });
      element("anuluj-import").hidden = false;
      pokazPodgladImportu();
      for (let proba = 0; proba < brakujaceWiersze; proba++) {
        if (anulowano()) break;
        const przed = policzPuste(kontekstImportu().opis).length;
        if (przed >= zatwierdzone.length) break;
        element("postep-importu").textContent = `Tworzenie wierszy… ${proba} / ${brakujaceWiersze}`;
        await asystent.dodajWierszImportu(tabela, asystent.rozpoznajPrzyciskDodaj(tabela) || przycisk, anulowano);
        if (anulowano()) break;
        const po = policzPuste(kontekstImportu().opis).length;
        if (po !== przed + 1) throw new Error("CRM nie zwiększył liczby pustych wierszy o jeden. Import zatrzymano.");
      }
      for (const { osoba } of zatwierdzone) {
        if (anulowano()) break;
        element("postep-importu").textContent = `Dodawanie uczestników ${liczba} / ${zatwierdzone.length} · Brakujące wiersze na początku: ${brakujaceWiersze}`;
        const aktualny = kontekstImportu();
        if (asystent.ocenImport([osoba], aktualny.osoby)[0].stan !== "gotowy") continue;
        const puste = policzPuste(aktualny.opis);
        const wiersz = puste[0];
        if (!wiersz) throw new Error("Brak przygotowanego pustego wiersza. CRM zmienił tabelę podczas importu.");
        if (anulowano()) break;
        const poDodaniu = asystent.znajdzTabele().find(opis => opis.tabela === tabela);
        if (!poDodaniu || JSON.stringify(poDodaniu.kolumny) !== JSON.stringify(kontekst.opis.kolumny)) throw new Error("Kolumny CRM zmieniły się podczas importu. Sprawdź tabelę.");
        const pola = asystent.przygotujWierszImportu(wiersz, kontekst.imie, kontekst.nazwisko, osoba, domyslne, kontekst.opis.kolumny);
        wiersz.dataset.asystentImportRezerwacja = "true";
        wznowienie = { tabela, adres, osoba, nazwy: JSON.stringify([osoba.firstName, osoba.lastName]), pola, tekst: tekstImportu, tryb: trybImportu, poczatkowe: new Map(pola.map(({ pole }) => [pole, pole.value])) };
        for (const { pole, wartosc } of pola) {
          if (!pole.isConnected) throw new Error("CRM wymienił pola podczas importu.");
          asystent.wpiszWartosc(pole, wartosc);
          if (!pole.isConnected || pole.value !== wartosc) throw new Error("CRM zmienił wpisane pole.");
        }
        if (pola.some(({ pole, wartosc }) => !pole.isConnected || pole.value !== wartosc)) throw new Error("CRM zmienił wpisane pola. Sprawdź ostatni wiersz ręcznie przed ponowieniem.");
        liczba++;
        pamiec.add(asystent.kluczNazwy(osoba.nazwa));
        wznowienie = null;
        element("postep-importu").textContent = `Dodawanie uczestników ${liczba} / ${zatwierdzone.length}`;
        await new Promise(rozwiaz => setTimeout(rozwiaz, 0));
      }
      element("postep-importu").textContent = `${anulowano() ? "Anulowano. " : ""}Dodano ${liczba} uczestników. Sprawdź tabelę i kliknij Zapisz w CRM.`;
      element("ponow-import").hidden = !anulowano();
      if (!anulowano()) await usunOczekujacyImport();
    } catch (blad) {
      bladImportu = true;
      element("postep-importu").textContent = `Dodano ${liczba} z ${razem || osobyImportu.length}. Import zatrzymany na rekordzie ${wznowienie?.osoba.wiersz || liczba + 1}. ${blad.message} Sprawdź tabelę; formularz nie został zapisany.`;
      element("ponow-import").hidden = !rozpoczal;
      element("ponow-import").textContent = `Ponów od rekordu ${wznowienie?.osoba.wiersz || liczba + 1}`;
    } finally {
      importTrwa = false;
      ["przygotuj-import", "ponow-import", "kontynuuj-import", "analizuj-liste", "zamien-wszystkie", "dodaj-hurtowo", "dodaj-brakujacych", "porownaj", "faktyczna", "kolejnosc", "tabela", "nazwa", "nazwisko", "odczytaj-dodaj", "przycisk-dodaj"].forEach(nazwa => { element(nazwa).disabled = false; });
      element("anuluj-import").hidden = true;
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
    pokazPodgladImportu(); element("postep-importu").textContent = "Sprawdź podgląd i właściwy kontekst CRM. Import wymaga osobnego kliknięcia Dodaj uczestników.";
  });
  element("usun-import").addEventListener("click", () => { void usunOczekujacyImport(); });
  element("ponow-import").addEventListener("click", importujUczestnikow);
  element("zamien-wszystkie").addEventListener("click", () => { osobyImportu.forEach(asystent.zamienImieNazwisko); pokazPodgladImportu(); });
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

  function podpisUczestnikow(osoby) {
    return JSON.stringify(osoby.map(osoba => osoba.nazwa));
  }
  function pokazListeCRM(osoby) {
    element("lista-crm").replaceChildren();
    const szczegoly = document.createElement("details");
    dodajTekst(szczegoly, "summary", `Odczytano ${osoby.length} uczestników — sprawdź listę`);
    const lista = document.createElement("ul");
    osoby.forEach(osoba => dodajTekst(lista, "li", osoba.nazwa));
    szczegoly.append(lista);
    element("lista-crm").append(szczegoly);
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
      [`Lista CRM: ${podsumowanie.crm}`, `Lista faktyczna: ${podsumowanie.faktyczna}`, `🟢 Zgodne: ${podsumowanie.zgodne}`, `🟠 Do weryfikacji: ${podsumowanie.weryfikacja}`, `🔴 Do sprawdzenia: ${podsumowanie.brak}`, `🆕 Nieznalezione w CRM: ${podsumowanie.nowe}`].forEach(tekst => dodajTekst(element("wynik"), "p", tekst));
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
      komunikat("Porównano widoczne rekordy. Pomarańczowe pozycje wymagają ręcznej weryfikacji.");
      void dodajHistorie("Porównanie uczestników", osoby.length);
    } catch (blad) { komunikat(blad.message, true); }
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
    catch { komunikat("Nie udało się usunąć lokalnych danych. Sprawdź rozszerzenie.", true); }
  }
  function ustawWygasanie(czas) {
    clearTimeout(terminDanych);
    terminDanych = setTimeout(() => { void usunDane(); komunikat("Dane zgłoszenia wygasły po 2 godzinach."); }, Math.max(0, czas + 2 * 60 * 60 * 1000 - Date.now()));
  }
  function przygotujPrzypisania() {
    uniewaznijPrzypisania();
    const kluczeKlienta = ["firma", "ulica", "kod", "miastoFirmy", "telefonFirmy", "emailFirmy", "nip", "osoba"];
    const dane = asystent.polaZgloszenia.filter(pole => daneZgloszenia[pole.klucz] !== undefined && (element("zakres").value !== "klient" || kluczeKlienta.includes(pole.klucz)));
    const pola = asystent.znajdzPola();
    if (!dane.length || !pola.length) { komunikat("Brak danych lub widocznych pól formularza CRM.", true); return; }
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
      const oceny = pola.map((opis, indeks) => ({ opis, indeks, punkty: asystent.ocenPole(opis, okreslenia) })).sort((pierwszy, drugi) => drugi.punkty - pierwszy.punkty);
      oceny.forEach(({ opis, indeks, punkty }) => dodajOpcje(wybor, indeks, `${opis.etykieta.slice(0, 90)} · ${opis.pole.type || "select"}${punkty ? ` · dopasowanie ${punkty}` : ""}`));
      const najlepsze = oceny.filter(ocena => ocena.punkty === oceny[0].punkty && ocena.punkty >= 80);
      if (najlepsze.length === 1) wybor.value = String(najlepsze[0].indeks);
      const aktualna = dodajTekst(pojemnik, "p", "", "pomoc");
      let poprzedniaWartosc;
      const pokazAktualna = () => {
        const pole = wybor.value === "" ? null : pola[Number(wybor.value)]?.pole;
        poprzedniaWartosc = pole ? (["radio", "checkbox"].includes(pole.type) ? pole.checked : pole.value) : null;
        aktualna.textContent = pole ? `Obecnie: ${["radio", "checkbox"].includes(pole.type) ? (pole.checked ? "zaznaczone" : "niezaznaczone") : pole.value || "(puste)"}` : "Nie wskazano pola.";
        zgoda.checked = false;
      };
      wybor.addEventListener("change", pokazAktualna);
      pokazAktualna();
      pojemnik.append(wybor);
      element("przypisania").append(pojemnik);
      przypisania.push({ definicja, zgoda, wybor, pola, odczytajPoprzednia: () => poprzedniaWartosc });
    });
    element("wypelnij").hidden = false;
    komunikat("Przygotowano propozycje. Zaznacz pola, których przypisanie zostało sprawdzone.");
  }
  function wypelnij() {
    try {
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
        return { pole, pierwotna, wartosc: asystent.przygotujWartosc(pole, pierwotna) };
      });
      let wykonane = 0;
      try {
        operacje.forEach(operacja => {
          asystent.przygotujWartosc(operacja.pole, operacja.pierwotna);
          asystent.wpiszWartosc(operacja.pole, operacja.wartosc);
          wykonane++;
        });
      } catch {
        throw new Error(`CRM zmienił formularz w trakcie operacji. Uzupełniono ${wykonane} pól. Sprawdź dane i przygotuj przypisania ponownie.`);
      }
      uniewaznijPrzypisania();
      komunikat(`Uzupełniono ${wykonane} pól. Sprawdź formularz przed ręcznym zapisaniem w CRM.`);
      void dodajHistorie("Uzupełnienie pól", wykonane);
    } catch (blad) { komunikat(blad.message, true); }
  }
  function pobierzDomyslneUczestnika() {
    return asystent.domyslneUczestnika({ rola: element("domyslna-rola").value, telefon: element("domyslny-telefon").value,
      telefon2: element("domyslny-telefon2").value, email: element("domyslny-email").value });
  }
  for (const nazwa of ["domyslna-rola", "domyslny-telefon", "domyslny-telefon2", "domyslny-email"]) element(nazwa).addEventListener("change", () => { void zapisz("asystentDomyslneUczestnika", pobierzDomyslneUczestnika()); });
  element("pusty-uczestnik").addEventListener("click", async () => {
    if (importTrwa) return;
    element("pusty-uczestnik").disabled = true;
    importTrwa = true;
    try {
      const nowy = await asystent.wstawPustegoUczestnika(pobierzDomyslneUczestnika());
      komunikat(nowy ? "Dodano nowy wiersz i przygotowano pustego uczestnika." : "Dodano pustego uczestnika do formularza.");
    } catch (blad) { komunikat(blad.message, true); }
    finally { importTrwa = false; element("pusty-uczestnik").disabled = false; }
  });

  function odswiezWidok() {
    element("pusty-uczestnik").hidden = !asystent.formularzDodajWielu();
    if (!gospodarz.isConnected) document.body?.append(gospodarz);
    if (location.href !== ostatniAdres) {
      ustawDiagnostyke();
      ostatniAdres = location.href;
      asystent.wyczyscAkcjeDrukow();
      wyczyscWynik();
      uniewaznijPrzypisania();
      wybranaTabela = null;
      element("faktyczna").value = "";
      osobyImportu = [];
      bledyImportu = [];
      przyciskiImportu = [];
      przyciskAutomatyczny = null;
      tekstImportu = "";
      trybImportu = "";
      element("przycisk-dodaj").replaceChildren();
      element("podglad-importu").replaceChildren();
      element("akcje-uczestnikow").hidden = true;
      komunikat("Zmieniono widok CRM. Wskaż tabelę uczestników.");
    }
    const naglowki = [...document.querySelectorAll("h1, h2")].filter(asystent.widoczny);
    const widok = naglowki.length === 1 ? naglowki[0].textContent.trim().slice(0, 100) : "Widok CRM — wybierz tabelę lub formularz";
    element("widok").textContent = widok;
    if (widok !== ostatniWidok) { loguj("Zmiana widoku", { naglowki: naglowki.length }); ostatniWidok = widok; }
    odswiezTabele();
    const rozpoznana = asystent.rozpoznajTabeleDodajWielu(tabele);
    if (tabelaAutomatyczna && rozpoznana?.tabela !== tabelaAutomatyczna) {
      wybranaTabela = null; tabelaAutomatyczna = null; wyczyscWynik();
      element("tabela").value = ""; element("kolumny").hidden = true;
    }
    if (przyciskAutomatyczny && (rozpoznana?.tabela !== wybranaTabela || asystent.rozpoznajPrzyciskDodaj(wybranaTabela) !== przyciskAutomatyczny)) {
      przyciskiImportu = []; element("przycisk-dodaj").replaceChildren(); przyciskAutomatyczny = null;
      dodajOpcje(element("przycisk-dodaj"), "", "Wybierz sprawdzony przycisk");
    }
    if (!wybranaTabela) {
      const indeks = tabele.indexOf(rozpoznana);
      if (indeks >= 0) { element("tabela").value = String(indeks); wybierzTabele(); tabelaAutomatyczna = rozpoznana.tabela; }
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
          komunikat("Lista CRM zmieniła się. Wykonaj porównanie ponownie.");
        }
      } catch { wyczyscWynik(); komunikat("Tabela uczestników zmieniła się. Wybierz ją ponownie.", true); }
    }
    element("nawigacja").replaceChildren();
    asystent.znajdzNawigacje().forEach(cel => {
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
  ["nazwa", "nazwisko", "faktyczna"].forEach(nazwa => element(nazwa).addEventListener("input", () => { wyczyscWynik(); element("lista-crm").replaceChildren(); }));
  for (const nazwa of ["faktyczna", "kolejnosc"]) element(nazwa).addEventListener("input", () => {
    if (nazwa === "kolejnosc") void zapisz("asystentKolejnoscUczestnikow", element("kolejnosc").value);
    element("akcje-uczestnikow").hidden = true;
    element("podglad-importu").replaceChildren();
    wyczyscWynik();
  });
  element("porownaj").addEventListener("click", porownaj);
  element("wyczysc").addEventListener("click", () => { wyczyscWynik(); komunikat("Usunięto wynik i podświetlenia."); });
  element("odczytaj").addEventListener("click", () => {
    try { const osoby = pobierzUczestnikow(); pokazListeCRM(osoby); komunikat(`Odczytano ${osoby.length} uczestników. Sprawdź listę przed porównaniem.`); }
    catch (blad) { komunikat(blad.message, true); }
  });
  element("parsuj").addEventListener("click", async () => {
    const wynik = asystent.parsujZgloszenie(element("wiadomosc").value);
    daneZgloszenia = wynik.dane;
    uniewaznijPrzypisania();
    pokazDane();
    const czas = Date.now();
    await zapisz("asystentDane", { czas, dane: daneZgloszenia });
    ustawWygasanie(czas);
    komunikat(`Rozpoznano ${Object.keys(daneZgloszenia).length} pól.${wynik.bledy.length ? " " + wynik.bledy.map(blad => `Wiersz ${blad.wiersz}: ${blad.powod}`).join(" ") : " Sprawdź dane przed uzupełnieniem formularza."}`, wynik.bledy.length > 0);
  });
  element("usun-dane").addEventListener("click", () => { void usunDane(); komunikat("Usunięto dane robocze zgłoszenia."); });
  element("przygotuj").addEventListener("click", przygotujPrzypisania);
  element("zakres").addEventListener("change", uniewaznijPrzypisania);
  element("wypelnij").addEventListener("click", wypelnij);
  element("usun-historie").addEventListener("click", () => { historia = []; pokazHistorie(); void zapisz("asystentHistoria", []); });

  async function uruchom() {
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
      ustawienia = { zwiniety: zapis.asystentUstawienia?.zwiniety === true, diagnostyka: zapis.asystentUstawienia?.diagnostyka === true, trybDiagnostyczny: zapis.asystentUstawienia?.trybDiagnostyczny === true, domyslneSzablonySemper: zapis.asystentUstawienia?.domyslneSzablonySemper !== false };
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
    } catch { ustawienia.domyslneSzablonySemper = false; komunikat("Pamięć rozszerzenia jest niedostępna. Panel działa bez zapisanych ustawień.", true); }
    przekazSzablonySemper();
    ustawZwiniecie(ustawienia.zwiniety);
    element("diagnostyka").checked = ustawienia.diagnostyka;
    ustawDiagnostyke();
    pokazHistorie();
    pokazDane();
    odswiezWidok();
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
        return true;
      });
      if (istotne) stanObserwatora.liczbaPartii++;
      if (istotne && !terminOdswiezenia) terminOdswiezenia = setTimeout(() => { terminOdswiezenia = undefined; odswiezWidok(); }, 300);
    });
    obserwator.observe(document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeOldValue: true, attributeFilter: ["class", "hidden", "href", "id", "name", "aria-label", "aria-hidden"] });
    stanObserwatora.aktywny = true;
    // Zmiany wartości pól nie zawsze generują mutację DOM.
    document.addEventListener("input", zdarzenie => {
      if (porownanieAktywne && wybranaTabela?.contains(zdarzenie.target)) { wyczyscWynik(); komunikat("Zmieniono dane uczestnika. Wykonaj porównanie ponownie."); }
    });
    setInterval(() => { if (location.href !== ostatniAdres || !gospodarz.isConnected) odswiezWidok(); }, 1000);
  }
  void uruchom();
})();
