# Kalendarz CRM — konfiguracja i naprawa (2026-10-19)

## Zakres i przyczyna

Adapter pomijał zwykły `szko.php` przez warunek wymagający parametru `show`.
Dwa miesiące były wpisane na stałe, a odłączenie usuwało tylko listenery, bez
przywracania opcji jQuery UI. Nie istniał wspólny model konfiguracji kalendarza.
Zachowano istniejący Datepicker i pozostałe moduły F1–F5/V1–V3.

## Rozpoznawanie kalendarzy

| Lokalizacja | Rozpoznawanie |
| --- | --- |
| Wyszukiwarka szkoleń | Dokładny pathname `/cmr/wavepanel/szko.php`, bez parametru `show`; istniejący `input.hasDatepicker` i rzeczywiste dane `jQuery.data(pole, "datepicker")` |
| Formularz — Termin od | `#forma #picker1 input#adm_czas[name="params[czas1]"][type="text"]` |
| Formularz — Termin do | `#forma #picker2 input#adm_czas1[name="params[czas2]"][type="text"]` |

Pola formularza muszą być jednoznaczne i należeć do tego samego formularza.
Nie tworzymy instancji ani nie podłączamy zwykłych pól tekstowych. Widok szczegółów
`szko.php?show=...` jest wyłączony: brak potwierdzonej mapy jego pól. Pozostałe
adresy CRM nie otrzymują adaptera. Nie dodano fikcyjnych lokalizacji.
W wyszukiwarce rozpoznanie opiera się na istniejącym komponencie, a nie wymyślonym
id/name pola. Aktualnego DOM produkcyjnej wyszukiwarki nie odczytano w tej sesji;
nie potwierdzono, że wszystkie jej kalendarze korzystają ze zgodnego jQuery UI.
Inny komponent pozostaje bez zmian i wymaga osobnej diagnozy.

## Ustawienia

W obu panelach użyj istniejącego przycisku **Konfiguracja / Zgłoś problem** albo
**Opcji rozszerzenia**, następnie sekcji **KALENDARZ CRM**. Wybierz tryb,
lokalizacje, 1/2/3 miesiące i układ, sprawdź uproszczony podgląd, kliknij
**Zapisz kalendarz**. Podgląd przedstawia kolejne miesiące od bieżącego, bez zapytań
CRM. W trybie klasycznym pokazuje informację o oryginalnym kalendarzu.
Dla jednego miesiąca kontrolka orientacji jest nieaktywna; zapisany układ pozostaje.

Osobny klucz `chrome.storage.local/asystentKalendarzCRM`:

```json
{
  "tryb": "ulepszony",
  "liczbaMiesiecy": 2,
  "uklad": "poziomy",
  "lokalizacje": {
    "wyszukiwarkaSzkolen": true,
    "terminOd": true,
    "terminDo": true
  }
}
```

To jawna konfiguracja domyślna również dla wcześniejszych instalacji bez klucza.
Nie migrujemy ani nie nadpisujemy innych kluczy. Brakujące/niepoprawne pola
konfiguracji mają domyślne wartości; zapisane poprawne wybory zostają zachowane.
Nie zapisujemy nic na serwerze ani w localStorage CRM. Błąd odczytu storage
pozostawia kalendarz CRM bez modyfikacji.

## Układ i zachowanie

Natywne `numberOfMonths`: poziomo `[1, N]`, pionowo `[N, 1]`. Kolejność i zmianę
roku wylicza Datepicker; `showCurrentAtPos: 0`, `stepMonths: 1`.
Zmiana układu/liczby miesięcy trafia do adaptera od razu i jest stosowana przy
następnym otwarciu. Otwarty popup zachowuje bieżący układ do zamknięcia.
Tryb klasyczny lub wyłączenie lokalizacji natychmiast odłącza odpowiednie adaptery,
zamyka ich popup i przywraca ustawienia. Liczba miesięcy/układ pozostają zapisane.

Powrót przywraca oryginalne opcje (również brak własnej opcji i dziedziczenie
ustawień Datepickera), callbacki, showOn, animację, minDate i defaultDate.
Instancja CRM nie jest niszczona. Oryginalny przycisk/dopisek jest zachowywany
przez detach, wraz z handlerami. Usuwane są własne klasy, listenery i obserwatory
instancji. Odłączenie całego adaptera wyłącza również jego obserwator dokumentu.
Powtórne odłączenie i uruchomienie są idempotentne.

Zmiana opcji w jQuery UI może przepisać input i altField: adapter zachowuje ich
bieżący tekst przed operacją i odtwarza go po niej. Nie wywołuje submit ani
change przy zmianie konfiguracji. onSelect, onChangeMonthYear, format i natywne
jQuery change przy wyborze pozostają obsługiwane przez CRM. Pusty Termin do
może otworzyć miesiąc daty Termin od bez wpisywania wartości pola.
Weekendy i przeszłe dni są wybieralne w trybie ulepszonym; zachowano kolory
weekendów, przeszłości, dzisiaj i zielonego zaznaczenia.

Popup preferuje miejsce pod polem, następnie nad nim; przy braku miejsca ma
przewijanie wewnętrzne. Wąski ekran przewija układ poziomy bez zmiany orientacji.
CSS działa wyłącznie na aktywnym popupie Asystenta. Scroll i resize przeliczają
pozycję. Przy otwarciu przewijanie popupu wraca do pierwszego miesiąca.

## MAIN, ISOLATED, panele i diagnostyka

`kalendarz-ustawienia.js` zawiera wspólny model dla Opcji i ISOLATED. Tylko
ISOLATED odczytuje storage, odbiera onChanged i przekazuje do MAIN ograniczony
JSON przez CustomEvent. Gotowość MAIN odtwarza ostatnią konfigurację; licznik
rewizji chroni przed nadpisaniem nowszej zmiany opóźnionym odczytem początkowym.
MAIN waliduje typ, długość, tryb, układ, liczbę i booleany lokalizacji.
Nie istnieje kanał pozwalający stronie zapisywać storage ani wykonywać innych
operacji rozszerzenia. Skrypty MAIN i ISOLATED mają różne pliki wejściowe.
Nie dodano uprawnień, bibliotek, serwera ani integracji.

Kalendarz działa niezależnie od otwarcia panelu. Oba panele otwierają tę samą
stronę Opcji. Service worker i kontroler panelu nie wymagają nowego kanału.
Bezpieczny raport serwisowy otrzymuje sekcję `kalendarz`: tryb, miesiące, układ,
widok, rozpoznanie, aktywność i wersję Datepickera. `nierozpoznana` oznacza brak
zgodnej instancji w chwili migawki, również przed leniwą inicjalizacją.
Raport ponownie filtruje pola według list dozwolonych; nie zawiera wartości dat.
Stan przesłany z MAIN ma charakter diagnostyczny, nie nadaje uprawnień.

## Weryfikacja i ograniczenia

- Testy jednostkowe: **115/115 PASS**, w tym 12 kalendarza: ustawienia domyślne,
  starszy/niepełny zapis, sześć układów, dni, geometria, wyścig storage i redakcja.
- `testy/kalendarz.cjs`: PASS; dotychczasowe regresje oraz **72 kombinacje**
  (wyszukiwarka, dodawanie, edycja × sześć układów × cztery szerokości).
  Dodatkowo przełom roku, klasyczny/ulepszony, wyłączone lokalizacje,
  aktualizacja otwartego popupu od następnego otwarcia, odłączenie/podłączenie,
  callbacki, oryginalny przycisk z handlerem, instancja, format i altField.
- `testy/kalendarz-mv3.cjs`: PASS; prawdziwe rozszerzenie w lokalnym Chrome,
  storage/ISOLATED/MAIN, Opcje i podgląd, zachowanie zapisu po reload Opcji,
  oba ustawienia trybu panelu, działanie kalendarza przy zamkniętym panelu.
- `tryby-mv3.cjs`: PASS; rzeczywisty natywny panel, wspólne operacje i raporty.
- Łącznie **17/17 skryptów przeglądarkowych PASS**: `kalendarz`, `kalendarz-mv3`,
  `przegladarka`, `panel`, `diagnostyka`, `import`, `hurtowy-import`,
  `pusty-uczestnik`, `rozpoznanie-importu`, `program`, `szablony`, `wybor-klienta`,
  `mv3`, `tryby-mv3`, `udostepnianie`, `system-wizualny`, `logo`.
- Zrzuty `testy/kalendarz-{wyszukiwarka,formularz,edycja}-*.png`: 72 obrazy
  układów przy 320/370/700/1024 px; dodatkowo trzy klasyczne i podgląd Opcji.
  Automatycznie sprawdzono geometrię wszystkich kombinacji. Ocenę wzrokową
  wykonano na wybranych zrzutach, nie na wszystkich 76 obrazach.
- Kontrola składni 46 plików JS/CJS: PASS.

Lokalny JS to jQuery **3.7.1** i jQuery UI **1.14.1**, CSS z CRM **1.8.20**.
Repozytorium dokumentuje wcześniejszy odczyt produkcyjnego JS **1.8.20**;
aktualnej zmiany nie uruchomiono na tym JS. Nie pobierano bibliotek z internetu.
Obsługa macierzy miesięcy i przywracanie opcji wymagają końcowego sprawdzenia
na rzeczywistej wersji CRM. Wyników lokalnych nie należy traktować jako PASS 1.8.20.

Znany inicjalizator formularza terminów jest uruchamiany przez istniejący
focusin wrappera. Nie znamy inicjalizatora wyszukiwarki: jeśli CRM utworzy
instancję dopiero po fazie capture focusu, ulepszenie zostanie nałożone przez
obserwator po inicjalizacji; pierwsze otwarcie może jeszcze mieć natywny wygląd.
Nie zastępujemy tego nieznanego mechanizmu własną instancją. Formularze innych
modułów i niezgodne kalendarze pozostają bez zmian.

Po wdrożeniu przeładuj rozszerzenie w `chrome://extensions`, następnie karty CRM.
Późniejsze zmiany konfiguracji nie wymagają odświeżania CRM. Test produkcyjny
tej zmiany: **NIEWYKONANY**. Nie wykonywano zapisów produkcyjnych, commit ani push.

## Zmienione pliki

- `kalendarz.js`, `kalendarz-crm.js`, `kalendarz.css`: opcje, odwracanie zmian,
  lokalizacje, układy, popup i cykl życia.
- `kalendarz-ustawienia.js`, `manifest.json`: model, ISOLATED i przekazanie konfiguracji.
- `ustawienia.html`, `ustawienia.js`, `ustawienia.css`: jedna wspólna sekcja Opcji.
- `panel.js`, `statusy.js`: filtrowana diagnostyka kalendarza.
- `testy/kalendarz.html`, `testy/kalendarz.test.cjs`, `testy/kalendarz.cjs`,
  `testy/kalendarz-mv3.cjs` oraz zrzuty kalendarza: testy i dowody wizualne.
- `README.md`, `docs/v2/INSTRUKCJA_UZYTKOWNIKA.md`, ten dokument: opis konfiguracji.
- `narzedzia/przygotuj-wydanie.ps1`: dołączenie adaptera i instrukcji do przyszłej paczki.
  Istniejąca paczka w `wydania/` nie została przebudowana.
