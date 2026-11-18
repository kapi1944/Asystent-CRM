# Asystent CRM 2.0 — F3: statusy i diagnostyka

Data: 2026-10-16. Baza: istniejące F1/F2, bez nowego projektu, przepisywania
parserów, nowego importera ani migracji wizualnej V3. Katalog nadal nie zawiera
`.git`: `git status --short` zgłasza brak repozytorium. Nie potwierdzono gałęzi
ani diffu względem zdalnego repozytorium. Bez resetowania, commitu i pushu.

## Wspólny model statusu

`statusy.js` zawiera jeden katalog kodów, fabrykę statusów, rejestr diagnostyczny,
prezentację komunikatu i generator bezpiecznego raportu serwisowego. Ten sam
moduł jest ładowany w content script i dokumencie natywnego panelu bocznego.

Każdy status zawiera:

- `kod`: jednoznaczny kod z katalogu; nieznany kod jest odrzucany;
- `typ`: SUCCESS, INFO, WARNING, ERROR albo PROGRESS, ustalany przez katalog;
- `tytul` i `komunikat`: krótka informacja dla użytkownika;
- `szczegoly`: opcjonalne lokalne wyjaśnienie;
- `dzialanie`: sugerowany następny krok, pusty, gdy nie jest potrzebny;
- `kontekst`: rodzaj operacji i dozwolone liczniki;
- `czas`: czas utworzenia w ISO UTC.

Przykład: CRM_FORM_RECOGNIZED ma typ SUCCESS, tytuł „Formularz gotowy” i opis
„Można rozpocząć dodawanie uczestników”. CRM_TABLE_NOT_FOUND ma typ WARNING
i polecenie otwarcia właściwego formularza CRM. Pozostawiono dotychczasowy
układ panelu; komunikaty otrzymują atrybuty data-status-kod/data-status-typ,
tytuł i sugerowane działanie. Nie wprowadzono nowej warstwy wizualnej.

Przejścia stanów i klasyfikacja wynikają z kodów, flag i wyników operacji.
Nie analizuje się tekstu komunikatu w celu ustalenia sukcesu lub błędu.
Adapter druków zwraca teraz także wynik ustrukturyzowany; jego dotychczasowe
wywołania zwracające opis pozostają zgodne z istniejącymi testami.

## Podsumowanie uczestników

Dodano wyłącznie agregację `podsumujOcenyImportu(oceny, bledy)` w uczestnicy.js.
Wejściem są dotychczasowe wyniki ocenImport i błędy istniejącego parsera.
Nie zmieniono reguł dopasowania, kolejności pól, deduplikacji ani wykonywania importu.
Panel wylicza podsumowanie raz przy budowaniu podglądu. Drugi widok otrzymuje
ten sam podgląd oraz tę samą strukturę podsumowania przez kontroler F2.

| Licznik | Znaczenie |
| --- | --- |
| rozpoznani | Liczba rekordów zwróconych przez parser i ocenionych przez ocenImport |
| wszystkie | Rozpoznani + błędne pozycje parsera z numerem większym od zera |
| poprawni | Rekordy sklasyfikowane jako gotowy, istnieje, duplikat lub pomin |
| wymagajacy | Rekordy bledny, kolejnosc, mozliwy oraz błędne pozycje parsera |
| duplikaty | Kategoria duplikat istniejącego mechanizmu oceny |
| istniejacy | Kategoria istnieje, również jawna decyzja „To ta sama osoba” |
| gotowi | Wyłącznie kategoria gotowy; zasila także etykietę przycisku dodawania |
| pominieci | Wyłącznie kategoria pomin |
| bledyParsera | Liczba błędnych pozycji z dodatnim numerem |
| blokadaLimitu | Błąd globalny z numerem 0; nie jest dodatkową osobą |

Obowiązują równości:

```text
wszystkie = poprawni + wymagajacy
poprawni = gotowi + istniejacy + duplikaty + pominieci
wszystkie = rozpoznani + bledyParsera
```

„Poprawne” oznacza tutaj rekordy rozstrzygnięte przez klasyfikację, a nie osoby
gotowe do importu. Duplikaty, istniejący i pominięci są podzbiorami poprawnych;
nie należy dodawać wszystkich wyświetlanych liczników do siebie. Rekord fuzzy
nie jest już jednocześnie liczony jako poprawny i wymagający sprawdzenia.
Etykieta „Pozycje wejściowe” uwzględnia także listę kilku osób w jednym wierszu.

Edycja inline, zamiana, potwierdzenie kolejności i decyzje w podglądzie korzystają
z istniejącej ponownej oceny. Podsumowanie i jego SUCCESS/WARNING są odświeżane
z tego samego wyniku. Zmiana surowej listy/kolejności zeruje poprzednią migawkę
do czasu ponownej analizy. Nieznany stan oceny nie jest pomijany po cichu.

## Diagnostyka i źródła danych

Dotychczasowy `diagnostyka.js.generujRaport` nadal redaguje strukturę DOM,
etykiety, adresy i identyfikatory. Dodano pole `stanOperacyjny`, zbudowane
przez ten sam bezpieczny generator co raport serwisowy.

| Dane raportu serwisowego | Źródło i ograniczenia |
| --- | --- |
| wersjaRozszerzenia | runtime.getManifest().version; dozwolony wyłącznie numeryczny format wersji |
| trybPanelu | Stan ustawień i kontrolera F2; tylko plywajacy/boczny |
| polaczenie | Wiadomości/Port i potwierdzenia połączenia; w karcie znacznik ostatniego kontaktu, po 6 s bez potwierdzenia stan rozłączony |
| widok | Stałe rozpoznane rodzaje: dodaj-wielu, lista-uczestnikow, formularz, nierozpoznany; bez surowego h1/h2 |
| formularz | Wynik formularzDodajWielu i obecność formularza: dodaj-wielu/inny/brak |
| adapter | Bieżący adapter uczestników: gotowy/wymaga-przypisania/brak; wyniki druków są kodami zdarzeń |
| obserwator | Istniejący stan centralnego MutationObserver: aktywność, liczba partii, opóźnienie 300 ms |
| import | Jawny stan operacji i liczniki wykonane/razem; bez uczestników i wartości pól |
| ostatniaOperacja | Kod, typ, czas i dozwolone liczniki ostatniej operacji; bez komunikatu i szczegółów wyjątku |
| bledyOstrzezenia | Zdarzenia WARNING/ERROR ze wspólnego rejestru, wyłącznie bezpieczne pola |
| niezgodnosci | Kody: brak wybranej tabeli, częściowy import, podgląd wymagający sprawdzenia; dodatkowe zmiany kontekstu są zdarzeniami |
| czas / czasDanych | Czas wygenerowania raportu i czas źródłowej migawki, jeśli raport powstał z wcześniejszego stanu |

Stan importu przyjmuje: bezczynny, podglad, trwa, zakonczony, anulowany,
zatrzymany lub oczekujacy. Zmiana komunikatu UI nie zmienia tych flag.
Raport nie oznacza potwierdzenia zapisu danych na serwerze CRM.

## Historia i prywatność

Historia użytkownika `asystentHistoria` zachowuje dotychczasowe operacje,
liczniki, limit 50 wpisów i własny przycisk czyszczenia. Nie dodano do niej
zdarzeń połączenia, raportowania, ostrzeżeń ani postępu importu.

Rejestr diagnostyczny jest osobny i pozostaje wyłącznie w pamięci dokumentu:
do 50 ostatnich zmian statusów. Powtórzenie tego samego kodu i kontekstu w kanale
nie dodaje kolejnego wpisu. Wpis zawiera kod, typ, czas i kontekst z jawnej listy:
rodzaj operacji oraz nieujemne, ograniczone liczniki liczba/razem/wykonane/pominiete/bledne.
Nie zapisuje komunikatów ani szczegółów. Po reloadzie dokumentu rejestr znika.
Dotychczasowe ograniczenie powtórzeń logowania konsoli pozostaje aktywne.

Komunikat użytkownika może lokalnie zawierać wyjaśnienie błędu, ale raport
techniczny nigdy nie kopiuje jego tekstu. Generator ponownie filtruje także
przekazane mu z zewnątrz obiekty. Usuwa nieznane pola, surowe wyjątki, URL,
ID karty/terminu, nazwiska, adresy, e-maile, dane firmy i wartości formularzy.
Zamiast maskować dowolny tekst, przyjmuje wyłącznie znane kody, stałe rodzaje
widoku/adaptera, znaczniki czasu oraz ograniczone liczby i flagi.

Nie dodano kluczy chrome.storage ani trwałego zapisu list, raportów czy rejestru.
Dotychczasowe TTL zgłoszenia i oczekującego importu pozostają bez zmian.
Raporty nie są automatycznie wysyłane do żadnej usługi.

## Obsługa w obu trybach

W „Historia i ustawienia → Lokalny raport serwisowy” można przygotować raport,
obejrzeć JSON i dopiero potem go skopiować. Ten sam przycisk i generator działają
w widoku pływającym i jego projekcji w natywnym panelu.

Panel boczny ma dodatkowo małą sekcję „Raport serwisowy połączenia”, dostępną
także po zablokowaniu głównego widoku wskutek utraty Port. Nie jest to drugi
silnik diagnostyczny: ten sam generator łączy ostatnią bezpieczną migawkę karty
z lokalnym stanem komunikacji i zredagowanymi kodami zdarzeń. Stan rozłączony
i czas danych odróżniają migawkę od bieżącego połączenia. Przycisk kopiowania
jest odblokowywany dopiero po przygotowaniu podglądu.

## Weryfikacja

- 87/87 testów jednostkowych: dotychczasowe 82 oraz pięć testów F3.
- F3: wszystkie pięć typów i pełny model; odrzucanie nieznanego kodu; rozłączne
  liczniki i limit; rzeczywisty fuzzy i edycja; limit rejestru i brak retencji
  komunikatów; odporność raportu na wstrzyknięte dane osobowe i surowe wyjątki.
- 13 skryptów przeglądarkowych: przegladarka, panel, diagnostyka, import,
  hurtowy-import, pusty-uczestnik, rozpoznanie-importu, program, kalendarz,
  szablony, wybor-klienta, mv3 oraz tryby-mv3 — PASS. Skrypt rozpoznanie-importu
  wymagał aktualizacji asercji starej etykiety na kod CRM_FORM_RECOGNIZED;
  po tej korekcie wykonany ponownie z wynikiem PASS.
- Diagnostyka DOM: zachowane 14/14 scenariuszy redakcji i raportowania.
- Rzeczywiste MV3 i natywny sidePanel w Chrome 155.0.8059.40: ten sam raport
  przed/po zmianie trybu, SUCCESS/WARNING i liczniki 50 → 49 po edycji jednego
  nazwiska, odrzucenie starego kontekstu, raport po rozłączeniu, import 50 osób
  i kod IMPORT_COMPLETED, bez nowego trwałego zapisu danych osobowych.
- Składnia: 36/36 produkcyjnych JS i testowych CJS — PASS.

Testy uruchomiono w lokalnym Node.js/Playwright/Chrome. Żądania stron testowych
były przechwycone, bez połączenia z serwerem CRM i instalowania pakietów.
Istniejące testy odświeżyły obrazy podglądu w katalogu testy. Nie ma konfiguracji
lint/typecheck/build; nie oznaczono ich PASS.

```powershell
node --test --test-isolation=none testy/logika.test.cjs testy/import.test.cjs testy/program.test.cjs testy/kalendarz.test.cjs testy/pusty-uczestnik.test.cjs testy/tryby.test.cjs testy/statusy.test.cjs
node testy/diagnostyka.cjs
node testy/mv3.cjs
node testy/tryby-mv3.cjs
```

Wynik lokalnej weryfikacji F3: **PASS**. Nie wykonano testów na zalogowanym CRM,
produkcji ani długotrwałego profilu wydajności. Pozostają ograniczenia F1/F2,
w tym weryfikacja liczników serwera, faktycznych druków i pozostałych adapterów.
Nie deklaruje się ich poprawności na podstawie lokalnych testów F3.

## Wdrożone kody statusów

Poniższy katalog odpowiada definicjom używanym w kodzie produkcyjnym.

| Kod | Typ | Tytuł |
| --- | --- | --- |
| CRM_FORM_RECOGNIZED | SUCCESS | Formularz gotowy |
| CRM_TABLE_NOT_FOUND | WARNING | Nie znaleziono tabeli uczestników |
| CRM_TABLE_CHANGED | WARNING | Tabela uczestników zmieniła się |
| CRM_CONTEXT_CHANGED | WARNING | Zmieniono kontekst CRM |
| CRM_VIEW_CHANGED | INFO | Zmieniono widok CRM |
| CRM_READ_COMPLETED | SUCCESS | Lista odczytana |
| CRM_READ_FAILED | WARNING | Nie można odczytać listy |
| PARTICIPANTS_ANALYZED | SUCCESS | Lista przeanalizowana |
| PARTICIPANTS_REVIEW_REQUIRED | WARNING | Lista wymaga sprawdzenia |
| PARTICIPANT_INVALID | WARNING | Niepoprawny rekord |
| COMPARISON_COMPLETED | SUCCESS | Porównanie zakończone |
| COMPARISON_FAILED | WARNING | Porównanie wstrzymane |
| COMPARISON_INVALIDATED | INFO | Wynik nieaktualny |
| COMPARISON_CLEARED | INFO | Usunięto wynik |
| IMPORT_PREVIEW_READY | INFO | Podgląd importu gotowy |
| IMPORT_PENDING | INFO | Import oczekuje |
| IMPORT_NOTHING_TO_ADD | INFO | Brak osób do dodania |
| IMPORT_ROWS_PROGRESS | PROGRESS | Przygotowywanie wierszy |
| IMPORT_PROGRESS | PROGRESS | Dodawanie uczestników |
| IMPORT_COMPLETED | SUCCESS | Import zakończony |
| IMPORT_CANCELLED | WARNING | Import anulowany |
| IMPORT_FAILED | ERROR | Import zatrzymany |
| EMPTY_PARTICIPANTS_ADDED | SUCCESS | Dodano puste miejsca |
| EMPTY_PARTICIPANTS_FAILED | ERROR | Nie dodano całej partii |
| AUTOFILL_MAPPING_READY | INFO | Przypisania gotowe |
| AUTOFILL_DATA_MISSING | WARNING | Brak danych do uzupełnienia |
| AUTOFILL_COMPLETED | SUCCESS | Pola uzupełnione |
| AUTOFILL_FAILED | ERROR | Uzupełnianie wstrzymane |
| APPLICATION_PARSED | SUCCESS | Zgłoszenie odczytane |
| APPLICATION_REVIEW_REQUIRED | WARNING | Zgłoszenie wymaga sprawdzenia |
| WORK_DATA_CLEARED | INFO | Usunięto dane robocze |
| WORK_DATA_EXPIRED | INFO | Dane robocze wygasły |
| STORAGE_FAILED | ERROR | Pamięć lokalna niedostępna |
| PANEL_OPEN_FAILED | WARNING | Panel boczny niedostępny |
| CONNECTION_READY | SUCCESS | Połączono z CRM |
| CONNECTION_PENDING | PROGRESS | Łączenie z CRM |
| CONNECTION_LOST | WARNING | Brak połączenia z CRM |
| CONNECTION_TIMEOUT | ERROR | Brak odpowiedzi CRM |
| COMMAND_REJECTED | WARNING | Polecenie odrzucone |
| PANEL_FLOATING_ACTIVE | INFO | Panel pływający aktywny |
| DIAGNOSTICS_READY | SUCCESS | Raport gotowy |
| DIAGNOSTICS_FAILED | ERROR | Raport niedostępny |
| DIAGNOSTICS_IDLE | INFO | Diagnostyka gotowa |
| REPORT_COPIED | SUCCESS | Raport skopiowany |
| CLIPBOARD_FAILED | WARNING | Schowek niedostępny |
| DOCUMENTS_READY | SUCCESS | Pasek druków gotowy |
| DOCUMENTS_REVIEW_REQUIRED | WARNING | Druki wymagają sprawdzenia |
| DOCUMENT_ACTION_CALLED | INFO | Wywołano akcję druku |
| DOCUMENT_ACTION_FAILED | ERROR | Akcja druku niedostępna |
| GENERATOR_OPENED | SUCCESS | Generator otwarty |
| GENERATOR_FAILED | ERROR | Generator niedostępny |
