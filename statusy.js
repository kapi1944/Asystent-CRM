(() => {
  "use strict";
  const definicjeStatusow = {
    CRM_FORM_RECOGNIZED: ["SUCCESS", "Formularz gotowy", "Można rozpocząć dodawanie uczestników.", "Sprawdź podgląd przed dodaniem."],
    CRM_TABLE_NOT_FOUND: ["WARNING", "Nie znaleziono tabeli uczestników", "Brak właściwej tabeli w bieżącym widoku.", "Otwórz właściwy formularz CRM."],
    CRM_TABLE_CHANGED: ["WARNING", "Tabela uczestników zmieniła się", "Poprzedni odczyt jest nieaktualny.", "Wskaż tabelę i odczytaj ją ponownie."],
    CRM_CONTEXT_CHANGED: ["WARNING", "Zmieniono kontekst CRM", "Poprzednie przypisania nie są aktualne.", "Sprawdź kartę i termin, a następnie ponów analizę."],
    CRM_VIEW_CHANGED: ["INFO", "Zmieniono widok CRM", "Stan zależny od poprzedniego widoku został unieważniony.", "Wskaż tabelę uczestników."],
    CRM_READ_COMPLETED: ["SUCCESS", "Lista odczytana", "Odczytano widoczne wiersze CRM.", "Sprawdź listę przed porównaniem."],
    CRM_READ_FAILED: ["WARNING", "Nie można odczytać listy", "Tabela lub kolumny wymagają sprawdzenia.", "Wybierz właściwą tabelę i kolumny."],
    PARTICIPANTS_ANALYZED: ["SUCCESS", "Lista przeanalizowana", "Podgląd jest gotowy.", "Sprawdź statusy uczestników."],
    PARTICIPANTS_REVIEW_REQUIRED: ["WARNING", "Lista wymaga sprawdzenia", "Część rekordów wymaga decyzji lub poprawienia.", "Popraw albo wyklucz wskazane rekordy."],
    PARTICIPANT_INVALID: ["WARNING", "Niepoprawny rekord", "Nie można zatwierdzić poprawki.", "Wpisz jedną poprawną osobę."],
    COMPARISON_COMPLETED: ["SUCCESS", "Porównanie zakończone", "Porównano widoczne rekordy.", "Sprawdź niepewne dopasowania."],
    COMPARISON_FAILED: ["WARNING", "Porównanie wstrzymane", "Dane wymagają sprawdzenia.", "Sprawdź listę i kolumny CRM."],
    COMPARISON_INVALIDATED: ["INFO", "Wynik nieaktualny", "Dane uczestników zmieniły się.", "Wykonaj porównanie ponownie."],
    COMPARISON_CLEARED: ["INFO", "Usunięto wynik", "Wyczyszczono wynik i podświetlenia.", ""],
    IMPORT_PREVIEW_READY: ["INFO", "Podgląd importu gotowy", "Import wymaga osobnego zatwierdzenia.", "Sprawdź właściwy termin i uczestników."],
    IMPORT_PENDING: ["INFO", "Import oczekuje", "Lista została zachowana na czas przejścia do formularza.", "Otwórz właściwy formularz i wybierz Kontynuuj."],
    IMPORT_NOTHING_TO_ADD: ["INFO", "Brak osób do dodania", "Żaden rekord nie ma statusu gotowy.", "Sprawdź podgląd i niepewne rekordy."],
    IMPORT_ROWS_PROGRESS: ["PROGRESS", "Przygotowywanie wierszy", "Trwa tworzenie miejsc w formularzu.", "Możesz anulować kolejne działania."],
    IMPORT_PROGRESS: ["PROGRESS", "Dodawanie uczestników", "Trwa uzupełnianie formularza.", "Możesz anulować kolejne działania."],
    IMPORT_COMPLETED: ["SUCCESS", "Import zakończony", "Uzupełniono formularz.", "Sprawdź dane i zapisz formularz ręcznie w CRM."],
    IMPORT_CANCELLED: ["WARNING", "Import anulowany", "Zatrzymano kolejne działania.", "Sprawdź już dodane wiersze przed ponowieniem."],
    IMPORT_FAILED: ["ERROR", "Import zatrzymany", "Nie udało się zakończyć operacji.", "Sprawdź częściowe dane w formularzu przed ponowieniem."],
    EMPTY_PARTICIPANTS_ADDED: ["SUCCESS", "Dodano puste miejsca", "Przygotowano technicznych uczestników.", "Sprawdź formularz przed zapisaniem w CRM."],
    EMPTY_PARTICIPANTS_FAILED: ["ERROR", "Nie dodano całej partii", "Operacja pustych uczestników została wstrzymana.", "Sprawdź formularz przed ponowieniem."],
    AUTOFILL_MAPPING_READY: ["INFO", "Przypisania gotowe", "Przygotowano propozycje pól.", "Zaznacz tylko sprawdzone przypisania."],
    AUTOFILL_DATA_MISSING: ["WARNING", "Brak danych do uzupełnienia", "Brakuje danych lub pól formularza.", "Odczytaj zgłoszenie i otwórz właściwy formularz."],
    AUTOFILL_COMPLETED: ["SUCCESS", "Pola uzupełnione", "Uzupełniono zatwierdzone pola.", "Sprawdź formularz i zapisz go ręcznie."],
    AUTOFILL_FAILED: ["ERROR", "Uzupełnianie wstrzymane", "Nie można bezpiecznie zakończyć operacji.", "Sprawdź dane i przygotuj przypisania ponownie."],
    APPLICATION_PARSED: ["SUCCESS", "Zgłoszenie odczytane", "Dane są gotowe do sprawdzenia.", "Sprawdź dane przed uzupełnieniem formularza."],
    APPLICATION_REVIEW_REQUIRED: ["WARNING", "Zgłoszenie wymaga sprawdzenia", "Części danych nie rozpoznano jednoznacznie.", "Popraw dane wejściowe."],
    WORK_DATA_CLEARED: ["INFO", "Usunięto dane robocze", "Dane zgłoszenia zostały wyczyszczone.", ""],
    WORK_DATA_EXPIRED: ["INFO", "Dane robocze wygasły", "Minął czas przechowywania zgłoszenia.", "Odczytaj zgłoszenie ponownie, jeśli jest potrzebne."],
    STORAGE_FAILED: ["ERROR", "Pamięć lokalna niedostępna", "Nie udało się odczytać, zapisać lub usunąć danych.", "Sprawdź stan rozszerzenia."],
    PANEL_OPEN_FAILED: ["WARNING", "Panel boczny niedostępny", "Panel pływający pozostaje dostępny.", "Sprawdź wersję Chrome i przeładuj rozszerzenie."],
    CONNECTION_READY: ["SUCCESS", "Połączono z CRM", "Sterowanie dotyczy wskazanej karty.", ""],
    CONNECTION_PENDING: ["PROGRESS", "Łączenie z CRM", "Trwa sprawdzanie aktywnej karty.", "Poczekaj na potwierdzenie połączenia."],
    CONNECTION_LOST: ["WARNING", "Brak połączenia z CRM", "Sterowanie formularzem jest zablokowane.", "Otwórz CRM i połącz ponownie."],
    CONNECTION_TIMEOUT: ["ERROR", "Brak odpowiedzi CRM", "Przekroczono czas odpowiedzi.", "Sprawdź kartę CRM przed ponowieniem."],
    COMMAND_REJECTED: ["WARNING", "Polecenie odrzucone", "Kontekst lub kontrolka nie są aktualne.", "Sprawdź odświeżony podgląd."],
    PANEL_FLOATING_ACTIVE: ["INFO", "Panel pływający aktywny", "Sterowanie w panelu bocznym jest wyłączone.", "Możesz zamknąć panel boczny."],
    DIAGNOSTICS_READY: ["SUCCESS", "Raport gotowy", "Raport pozostaje lokalny.", "Sprawdź treść przed skopiowaniem."],
    DIAGNOSTICS_FAILED: ["ERROR", "Raport niedostępny", "Nie udało się wygenerować raportu.", "Odśwież widok i spróbuj ponownie."],
    DIAGNOSTICS_IDLE: ["INFO", "Diagnostyka gotowa", "Raport przedstawia stan w chwili wygenerowania.", "Wybierz Analizuj bieżący widok."],
    REPORT_COPIED: ["SUCCESS", "Raport skopiowany", "Raport jest w schowku.", "Sprawdź treść przed przekazaniem."],
    CLIPBOARD_FAILED: ["WARNING", "Schowek niedostępny", "Nie udało się skopiować raportu.", "Zaznacz raport i użyj Ctrl+C."],
    DOCUMENTS_READY: ["SUCCESS", "Pasek druków gotowy", "Dostępne są przypisane akcje CRM.", "Sprawdź wynik w dokumencie."],
    DOCUMENTS_REVIEW_REQUIRED: ["WARNING", "Druki wymagają sprawdzenia", "Przypisania lub położenie logo nie są potwierdzone.", "Sprawdź oryginalne kontrolki CRM."],
    DOCUMENT_ACTION_CALLED: ["INFO", "Wywołano akcję druku", "Nie potwierdzono zakończenia pobrania.", "Sprawdź dokument."],
    DOCUMENT_ACTION_FAILED: ["ERROR", "Akcja druku niedostępna", "Nie udało się wywołać potwierdzonej akcji.", "Sprawdź przypisania i oryginalne kontrolki."],
    GENERATOR_OPENED: ["SUCCESS", "Generator otwarty", "Otworzono lokalny generator programu.", ""],
    GENERATOR_FAILED: ["ERROR", "Generator niedostępny", "Nie udało się otworzyć generatora.", "Sprawdź rozszerzenie."]
  };
  function bezpiecznyKontekst(kontekst = {}) {
    const wynik = {};
    if (["import", "porownanie", "autofill", "puste-rekordy", "analiza", "diagnostyka", "druki", "polaczenie", "pamiec"].includes(kontekst.operacja)) wynik.operacja = kontekst.operacja;
    for (const klucz of ["liczba", "razem", "wykonane", "pominiete", "bledne"]) if (Number.isSafeInteger(kontekst[klucz]) && kontekst[klucz] >= 0 && kontekst[klucz] <= 1000000) wynik[klucz] = kontekst[klucz];
    return wynik;
  }
  function utworzStatus(kod, dane = {}) {
    if (!Object.hasOwn(definicjeStatusow, kod)) throw new TypeError("Nieznany kod statusu.");
    const [typ, tytul, opis, dzialanie] = definicjeStatusow[kod];
    return { kod, typ, tytul, komunikat: dane.komunikat ?? `${tytul}. ${opis}`, szczegoly: dane.szczegoly ?? "",
      dzialanie: dane.dzialanie ?? dzialanie, kontekst: bezpiecznyKontekst(dane.kontekst), czas: new Date().toISOString() };
  }
  function bezpieczneZdarzenie(status) {
    if (!status || !Object.hasOwn(definicjeStatusow, status.kod)) return null;
    return { kod: status.kod, typ: definicjeStatusow[status.kod][0], kontekst: bezpiecznyKontekst(status.kontekst),
      czas: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(status.czas) && Number.isFinite(Date.parse(status.czas)) ? status.czas : null };
  }
  function utworzRejestrStatusow() {
    const ostatnie = new Map();
    const zdarzenia = [];
    return {
      dodaj(status, kanal = "alert") {
        const zdarzenie = bezpieczneZdarzenie(status);
        const podpis = JSON.stringify([zdarzenie.kod, zdarzenie.kontekst]);
        if (ostatnie.get(kanal) !== podpis) { zdarzenia.push(zdarzenie); if (zdarzenia.length > 50) zdarzenia.shift(); ostatnie.set(kanal, podpis); }
        return status;
      },
      odczytaj() { return zdarzenia.map(zdarzenie => ({ ...zdarzenie, kontekst: { ...zdarzenie.kontekst } })); }
    };
  }
  function pokazStatus(element, status) {
    element.textContent = [status.komunikat, status.szczegoly, status.dzialanie].filter(Boolean).join(" ");
    element.setAttribute("data-status-kod", status.kod);
    element.setAttribute("data-status-typ", status.typ);
    element.title = status.tytul + " · " + status.kod;
    element.classList.toggle("blad", status.typ === "ERROR" || status.typ === "WARNING");
  }
  function modelPostepu(dane = {}) {
    const liczba = wartosc => Number.isSafeInteger(wartosc) && wartosc >= 0 && wartosc <= 1000000 ? wartosc : 0;
    const razem = liczba(dane.razem);
    const wykonane = Math.min(razem, liczba(dane.wykonane));
    const stany = ["bezczynny", "podglad", "trwa", "zakonczony", "anulowany", "zatrzymany", "oczekujacy", "czesciowy", "blad"];
    let stan = stany.includes(dane.stan) ? dane.stan : "bezczynny";
    if (stan === "zakonczony" && wykonane !== razem) stan = "czesciowy";
    return { stan, etap: ["kontrola", "wiersze", "pola", "weryfikacja"].includes(dane.etap) ? dane.etap : "kontrola",
      razem, wykonane, pozostalo: razem - wykonane, bledy: liczba(dane.bledy), zapisSerwera: "niepotwierdzony" };
  }
  function opisPostepu(dane) {
    const postep = modelPostepu(dane);
    return `Formularz: ${postep.wykonane} / ${postep.razem} · Pozostało: ${postep.pozostalo} · Błędy: ${postep.bledy} · Etap: ${postep.etap}. Zapis serwera niepotwierdzony.`;
  }
  function generujRaportSerwisowy(stan = {}, zdarzenia = []) {
    const wybierz = (wartosc, dozwolone, domyslna) => dozwolone.includes(wartosc) ? wartosc : domyslna;
    const liczba = wartosc => Number.isSafeInteger(wartosc) && wartosc >= 0 && wartosc <= 1000000 ? wartosc : 0;
    const lista = zdarzenia.map(bezpieczneZdarzenie).filter(Boolean).slice(-50);
    const czasDanych = stan.czasDanych || stan.czas;
    return { wersjaRaportu: 1, czas: new Date().toISOString(),
      czasDanych: /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(czasDanych) && Number.isFinite(Date.parse(czasDanych)) ? czasDanych : null,
      wersjaRozszerzenia: typeof stan.wersjaRozszerzenia === "string" && /^\d+(?:\.\d+){0,3}$/.test(stan.wersjaRozszerzenia) ? stan.wersjaRozszerzenia : "nieznana",
      trybPanelu: wybierz(stan.trybPanelu, ["plywajacy", "boczny"], "plywajacy"),
      kalendarz: stan.kalendarz ? {
        tryb: wybierz(stan.kalendarz.tryb, ["ulepszony", "klasyczny"], "nieznany"),
        liczbaMiesiecy: wybierz(stan.kalendarz.liczbaMiesiecy, [1, 2, 3], 2),
        uklad: wybierz(stan.kalendarz.uklad, ["poziomy", "pionowy"], "poziomy"),
        widok: wybierz(stan.kalendarz.widok, ["formularzTerminu", "wyszukiwarkaSzkolen", "szczegolySzkolenia"], "nierozpoznany"),
        instancja: wybierz(stan.kalendarz.instancja, ["rozpoznana", "nierozpoznana"], "nierozpoznana"),
        adapter: wybierz(stan.kalendarz.adapter, ["aktywny", "nieaktywny"], "nieaktywny"),
        wersja: /^\d+\.\d+\.\d+$/.test(stan.kalendarz.wersja) ? stan.kalendarz.wersja : "nieznana"
      } : null,
      polaczenie: wybierz(stan.polaczenie, ["lokalne", "polaczono", "oczekiwanie", "rozlaczono", "blad"], "rozlaczono"),
      widok: wybierz(stan.widok, ["dodaj-wielu", "lista-uczestnikow", "formularz", "nierozpoznany"], "nierozpoznany"),
      formularz: wybierz(stan.formularz, ["dodaj-wielu", "inny", "brak"], "brak"),
      adapter: wybierz(stan.adapter, ["gotowy", "wymaga-przypisania", "brak"], "brak"),
      obserwator: { aktywny: stan.obserwator?.aktywny === true, liczbaPartii: liczba(stan.obserwator?.liczbaPartii), opoznienieMs: 300 },
      import: modelPostepu(stan.import),
      ostatniaOperacja: bezpieczneZdarzenie(stan.ostatniaOperacja),
      niezgodnosci: [...new Set((Array.isArray(stan.niezgodnosci) ? stan.niezgodnosci : []).filter(kod => Object.hasOwn(definicjeStatusow, kod)))],
      bledyOstrzezenia: lista.filter(zdarzenie => ["WARNING", "ERROR"].includes(zdarzenie.typ)), zdarzenia: lista,
      ograniczenia: "Bez treści pól, danych osób, URL i identyfikatorów CRM. Raport jest lokalną migawką, nie potwierdzeniem zapisu serwera." };
  }
  const funkcje = { modelPostepu, opisPostepu, definicjeStatusow, utworzStatus, utworzRejestrStatusow, pokazStatus, generujRaportSerwisowy };
  globalThis.AsystentCRM = { ...globalThis.AsystentCRM, ...funkcje };
  if (typeof module !== "undefined") module.exports = funkcje;
})();
