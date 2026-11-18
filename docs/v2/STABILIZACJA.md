# Asystent CRM 2.0 — F1: stabilizacja

Data przeglądu: 2026-10-16. Zakres: istniejące lokalne rozszerzenie Manifest V3.

## Podstawa i granice weryfikacji

Przejrzano README.md, Asystent_CRM_dokumentacja.md, AUDYT.md, manifest,
wszystkie 13 produkcyjnych modułów JS, cztery pliki CSS, stronę generatora,
instrukcje diagnostyki i wyboru klienta oraz istniejące testy. Kod ma pierwszeństwo
przed historycznymi deklaracjami dokumentacji. Na przykład import, puste rekordy,
resize i edycja inline już istnieją; początkowa macierz AUDYT.md tego nie opisuje.
Obecny zestaw ma 76 testów jednostkowych, a nie historyczne 42.

`git status --short` oraz `git branch --show-current` zakończyły się komunikatem
`fatal: not a git repository (or any of the parent directories): .git`.
W tym katalogu nie ma metadanych Git. Nie można potwierdzić gałęzi, remote
`kapi1944/Asystent-CRM`, zmian względem HEAD ani autorstwa ostatnich zmian.
Nie inicjalizowano repozytorium, nie pobierano plików i nie wykonywano resetu,
commitu ani pushu. Przejrzano aktualne implementacje najnowszych lokalnych plików
uczestnicy.js, panel.js i dom.js (m.in. normalizacja parsera, inline, resize,
partie pustych uczestników i specjalna obsługa eventów Dodaj wielu).
Daty modyfikacji plików nie zastępują porównania Git.

Testy korzystały z lokalnego Node.js 24.17.0, pakietu Playwright z dołączonego
runtime i zainstalowanego Chrome. Żądania stron testowych przechwytywano lokalnie;
rozwiązywanie nazw było zablokowane. Nie odwiedzano CRM, nie wykonywano żądań do
jego serwera i nie instalowano zależności. PASS syntetycznego DOM nie oznacza
potwierdzenia zapisu lub zachowania serwera CRM.

## Aktualna mapa funkcjonalności

„Aktywna” oznacza obecność po załadowaniu odpowiednich skryptów i spełnieniu
warunków widoku. Ryzyko określa zależność od DOM, skutków operacji i zakresu testów,
a nie prawdopodobieństwo wyliczone statystycznie.

| Funkcja | Moduł | Status | Ryzyko regresji |
| --- | --- | --- | --- |
| Panel pływający, izolacja stylów, odtworzenie po usunięciu | panel.js | Aktywna, jedna instancja | Średnie: centralny moduł UI i operacji |
| Zwijanie, animacja, pamięć stanu | panel.js | Aktywna, inert i aria-hidden | Niskie: testy panelu |
| Przeciąganie obu stanów | panel.js | Aktywna, próg 5 px, Pointer Events, korekta viewportu | Średnie: gesty i resize |
| Zmiana rozmiaru | panel.js | Aktywna, 8 kierunków, pamięć wymiarów | Średnie: lokalnie 29 scenariuszy resize |
| Ustawienia panelu, logowania, danych domyślnych | panel.js | Aktywna, chrome.storage.local | Średnie: błędy pamięci i kilka kart |
| Odczyt i porównanie uczestników | dom.js, uczestnicy.js, panel.js, wyroznienia.css | Aktywna, tylko widoczne załadowane wiersze | Wysokie: filtry, paginacja, przebudowa DOM |
| Parser imienia i nazwiska | uczestnicy.js | Aktywna: tekst/TSV, e-mail, nagłówki, przecinki, średniki, łączniki, NFC; niepewne AUTO wymaga decyzji | Średnie: nieznane formaty i wieloczłonowe nazwy |
| Zamiana imię/nazwisko | uczestnicy.js, panel.js | Aktywna dla rekordu i całej listy podglądu; nie zmienia istniejących osób w CRM | Średnie: unieważnianie decyzji i porównania |
| Edycja inline | panel.js | Aktywna w podglądzie: imię, nazwisko, e-mail; Enter/blur, ponowna ocena | Średnie: kolejność focus/blur i decyzje |
| Hurtowe dodawanie, tylko brakujący | panel.js, dom.js, uczestnicy.js | Aktywna: podgląd, osobne zatwierdzenie, deduplikacja, timeout, cancel, wznowienie; bez Zapisz | Wysokie: asynchroniczne wiersze i kontekst |
| Oczekujący import między stronami | panel.js | Aktywna, jawne Kontynuuj i osobny start, TTL 2 h | Wysokie: brak potwierdzonego ID terminu |
| Pusty uczestnik i partie | dom.js, uczestnicy.js, panel.js | Aktywna w Dodaj wielu, 1–200, dokładnie 46 podkreślników i spacja, bez e-maila | Wysokie: znaczenie technicznego rekordu w CRM |
| Automatyczne uzupełnianie formularzy | zgloszenia.js, dom.js, panel.js | Aktywna po analizie jawnych etykiet i zatwierdzeniu mapowania, bez submit | Wysokie: etykiety, widgety, zdarzenia CRM |
| Domyślne szablony Semper | szablony-crm.js, panel.js | Aktywna dla nowego formularza i Chosen, wartości 7/13, przełącznik ON/OFF | Średnie: cykl formularza i jQuery CRM |
| Pasek druków i logo | dokumenty.js | Częściowo: proxy potwierdzonych oryginałów, trzy druki i logo zbiorcze; wymaga przypisania | Wysokie: realne druki, karta + logo i GÓRA/DÓŁ niepotwierdzone |
| Generator programów | program-parser.js, program-generator.js/html/css, tlo.js | Aktywna lokalna karta: parser, edycja, podgląd; brak eksportera dokumentów | Średnie: parser i otwieranie karty rozszerzenia |
| Kalendarze | kalendarz.js, kalendarz-crm.js/css | Aktywna na wybranych stronach terminów, dwa miesiące, leniwe jQuery UI | Wysokie: wersja widgetu i wymiana instancji |
| Wybieranie klientów i NIP | wybor-klienta.js/css | Częściowo: adapter autocomplete przetestowany lokalnie, brak produkcyjnego wywołania podlacz | Wysokie: brak potwierdzonego pola i mapy odpowiedzi |
| NIP z wiadomości | zgloszenia.js, dom.js | Aktywna normalizacja 10 cyfr i mapowanie pola; brak sumy kontrolnej i samodzielnego wyszukiwania | Średnie: ograniczona walidacja |
| Diagnostyka | diagnostyka.js, panel.js | Aktywna opcjonalnie: redagowana struktura, kopiowanie, stan obserwatora | Średnie: utrzymanie redakcji nowych pól |
| Historia operacji | panel.js | Aktywna: maks. 50 wpisów, czas, typ, liczniki; bez nazw osób | Niskie lokalnie, średnie dla kilku kart |
| Nawigacja | dom.js, panel.js | Aktywna: wyłącznie jednoznaczne istniejące linki CRM | Średnie: zależność od etykiet |
| Panel boczny Chrome | — | Zaplanowany, brak side_panel i uprawnienia sidePanel | Do ustalenia w F2 |
| Import plikowy, grupowanie osób firmy, zmiana statusu zgłaszającego, szkolenie Z i wyszukiwanie tytułu | — | Zaplanowane/historyczne wymagania; brak aktywnej implementacji tych operacji | Wymagają osobnej weryfikacji CRM |

## Potwierdzone problemy i poprawki F1

1. **Stary odczyt w panelu bez aktywnego porównania.** `odswiezWidok` kontrolował
   aktualność wyniku porównania, ale nie osobnego podglądu „Odczytano N uczestników”.
   Dodano podpis odczytanej listy i usuwanie podglądu po zmianie danych lub utracie
   tabeli. Następny jawny odczyt pokazuje bieżącą listę. Nie zmienia to liczników CRM.
2. **Niepełne wykrywanie zmian.** Obserwator nie obejmował atrybutów `style` i `value`,
   a listener reagował tylko na `input` i tylko przy aktywnym porównaniu. Dodano te
   atrybuty i obsługę `change`; zdarzenia z wybranej tabeli usuwają także sam odczyt.
   Test obejmuje usunięcie wiersza, filtr `display:none` i `change` bez `input`.
   Programowe przypisanie `.value` bez zdarzeń ani mutacji nadal wymaga ręcznego odczytu.
3. **Stary wynik po zmianach listy wejściowej.** Globalna zamiana pól oraz ponowna
   analiza nie czyściły porównania, mimo że zmieniały stan podglądu. Zamiana korzysta
   teraz z istniejącej lokalnej ścieżki unieważniania; analiza czyści wynik przed
   zbudowaniem nowego podglądu. Regresja zbiorczej zamiany odtworzona przed poprawką.
4. **Puste rekordy po zmianie terminu.** Podczas oczekiwania na nowy wiersz adres
   mógł zmienić się, zachowując tę samą tabelę i pathname Dodaj wielu. Operacja
   kontynuowała wpisywanie do innego kontekstu. Zapamiętano pełny URL na start;
   sprawdzany jest przed kolejną iteracją i po oczekiwaniu. Test przed poprawką
   nie zgłaszał błędu i wykonał operację; po poprawce brak wpisanych danych.
   Wiersze utworzone przez CRM w czasie oczekiwania pozostają do ręcznego sprawdzenia.
5. **Nieaktualne testy integracyjne.** `kalendarz.cjs` uruchamiał fixture pod
   `/testy/kalendarz.html`, gdzie adapter CRM zgodnie z kodem nie działa. Powstawał
   błąd inicjalizacji fixture i widoczny natywny popup. Test dostaje teraz dozwolony
   pathname z parametrem `show` i lokalny base dla zasobów. Kod kalendarza bez zmian.
   W `mv3.cjs` dodano otwarcie ustawień tabeli, wymagane Analizuj i oczekiwanie na
   koniec zwijania. Samo ładowanie MV3 nadal wymaga odrębnego potwierdzenia.

Zmiany produkcyjne ograniczono do panel.js i dom.js. Rozszerzono istniejące testy;
nie dodano infrastruktury, pakietów, integracji, migracji UI ani nowych danych w storage.

## Liczba uczestników po usunięciu — rozdzielenie przyczyn

**Nie ustalono przyczyny starego licznika na liście terminów rzeczywistego CRM.**
Rozszerzenie nie pobiera liczby uczestników z serwera, nie zapisuje cache listy
terminów i nie przypisuje wartości jej licznikom. `znajdzTabele` za każdym razem
odczytuje DOM, a `odczytajUczestnikow` tylko widoczne, aktualnie załadowane wiersze.
Potwierdzony błąd lokalny dotyczył tekstowego podglądu panelu, nie liczby pokazanej
przez CRM przy terminie. Rekordy techniczne i puste formularze nie są osobami
w porównaniu; CRM może liczyć je według innych zasad.

| Możliwa przyczyna | Co ustalono lokalnie | Sprawdzenie w CRM |
| --- | --- | --- |
| Stan rozszerzenia | Naprawiono nieaktualny podgląd; brak zapisu licznika CRM w kodzie | Powtórzyć bez rozszerzenia oraz po jego przeładowaniu |
| Nieodświeżony DOM listy terminów | Rozszerzenie nie wymusza odczytu serwera przy powrocie do listy | Porównać powrót do listy, jej natywne odświeżenie i pełny reload |
| Cache przeglądarki lub CRM | Brak dowodu w lokalnych plikach | Sprawdzić źródło odpowiedzi w DevTools i próbę z wyłączonym cache |
| Dane zwracane przez CRM | Brak odpowiedzi serwera w materiale | Porównać licznik w odpowiedzi z DOM oraz ponownie otwartą listą uczestników |
| Brak zapisu usunięcia albo inna definicja liczby | Brak dowodu | Potwierdzić sukces operacji, ten sam termin/ID, filtry, paginację i rekordy techniczne |

Na testowym terminie zapisać liczby przed i po zatwierdzonym usunięciu, potwierdzić
wynik zapisu CRM, a następnie wykonać powyższe porównania. Gdy odpowiedź serwera
ma starą liczbę, problem jest przed prezentacją rozszerzenia; gdy odpowiedź jest
aktualna, a DOM stary, sprawdzić odświeżanie UI CRM. Zbierać tylko zredagowane
liczniki, identyfikację widoku i statusy żądań, bez eksportowania danych osób.
Nie dodano fikcyjnego przeliczania ani nadpisywania liczników CRM.

## Odpowiedzialności panel.js i granice F2

| Obszar | Obecne fragmenty | Minimalny docelowy podział |
| --- | --- | --- |
| A. Interfejs | Shadow DOM, szablon i CSS, gesty, pokazListeCRM, pokazPodgladImportu, komunikat, render przypisań | panel.js jako widok pływający; przyszły panel boczny jako drugi widok |
| B. Stan operacji | osobyImportu, bledyImportu, importTrwa/importAnulowany, wznowienie, wprowadzone, podpisy i ostatniAdres | W F2 lokalny moduł operacji uczestników: cykl podgląd–start–cancel–wznowienie, bez referencji do kontrolek panelu |
| C. Komunikacja z CRM | pobierzUczestnikow, kontekstImportu, wywołania adapterów DOM, odswiezWidok, centralny MutationObserver | dom.js jako adapter strony; obserwator i kontrola kontekstu pozostają w content script |
| D. Logika biznesowa | Koordynacja ocen i importu, wybór gotowych rekordów, kolejność wypełniania, wypelnij | Czyste reguły pozostają w uczestnicy.js/zgloszenia.js; w F2 wydzielić tylko używaną koordynację operacji |
| E. Zapis ustawień | uruchom, zapisz, historia, TTL zgłoszenia i oczekującego importu | Przy drugim UI wydzielić mały moduł pamięci zachowujący klucze i TTL; osobno stan roboczy konkretnej karty |

Bezpieczne granice już istnieją: uczestnicy.js i zgloszenia.js działają bez DOM;
program-parser.js ma własny model; dom.js obsługuje faktyczne pola; dokumenty.js
proxy druków; tlo.js tylko otwiera generator. F1 korzysta z istniejącej funkcji
odswiezPoZmianieUczestnika i nie tworzy nieużywanych globalnych warstw.

W F2 najpierw wydzielić wykonywanie operacji uczestników z wstrzykiwanym odczytem
kontekstu i raportowaniem postępu; potem podłączyć oba widoki do tej samej operacji.
Panel boczny nie ma bezpośredniego DOM karty. Potrzebna będzie jawna komunikacja
z content script i identyfikacja karty/terminu. Nie przesyłać w komunikatach DOM,
surowego HTML ani danych wszystkich otwartych kart. Nie dodano teraz takiej warstwy.
Każda operacja powinna ponownie sprawdzać kontekst przed efektem i po oczekiwaniu.

## Kontrola bezpieczeństwa i pozostałe ryzyka

- Panel ma strażnika `asystent.uruchomiony`; ponowny skrypt panelu nie instaluje
  kolejnych listenerów ani obserwatorów. Szablony i wybór klienta mają osobne
  strażniki, kalendarz wiąże stan z instancją jQuery. dom.js nie ma strażnika
  ponownego wstrzyknięcia: ręczna reiniekcja całego zestawu może powielać listenery
  usuwania podświetlenia. Standardowy manifest wstrzykuje go raz na dokument.
- Import i puste rekordy współdzielą `importTrwa`. Blokada jest sprawdzana przed
  startem; hurtowy import blokuje edytory podglądu. Timeout, wznowienie i cancel
  mają testy. Blokada dotyczy jednej karty, nie wszystkich kart CRM.
- Centralny obserwator panelu sprawdza oczekiwania na wiersze i ogranicza pełne
  odświeżenie do 300 ms. Ignoruje zmiany własnych klas podświetlenia i gospodarza.
  Szablony i kalendarze mają osobne obserwatory w MAIN; testy obejmują wielokrotną
  inicjalizację i mutacje. Nie wykonano długotrwałego profilu pamięci ani obciążenia.
- URL jest sprawdzany również co sekundę. Zmiana URL usuwa tabelę, porównanie,
  przypisania druków/pól i listę wejściową. Wymiana tabeli usuwa jej wybór.
  Zmiana ukrytego ID terminu bez URL lub wymiany tabeli nie stanowi obecnie
  potwierdzonego kontekstu. Oczekujący import jawnie wymaga sprawdzenia terminu.
- Nie ma nowych logów danych osób. Obecne wywołania loguj przekazują stałe
  komunikaty i liczniki, z ograniczeniem powtórzeń. Raport redaguje wartości pól,
  teksty spoza słownika, parametry URL i treści handlerów; test prywatności 14/14.
  Lokalny podgląd i podpowiedzi przypisań mogą zawierać dane bieżącego CRM.
- Storage: `asystentUstawienia` (pozycja, rozmiar, przełączniki),
  `asystentHistoria` (do 50 wpisów z licznikami), `asystentPozycjaLogo`,
  `asystentKolejnoscUczestnikow`, `asystentDomyslneUczestnika` (także edytowalne
  telefony/e-mail), `asystentDane` (dane zgłoszenia) i `asystentOczekujacyImport`
  (osoby, surowe wejście, czas i kontekst). Dwa ostatnie mają TTL 2 h usuwany
  w aktywnym panelu lub przy następnym otwarciu; bez otwartych kart zapis może
  fizycznie pozostać dłużej. Dane domyślne nie mają TTL. F1 nie zwiększa retencji.
- Kilka kart współdzieli storage bez transakcyjnego scalania historii/ustawień
  i bez wersjonowania usuwania danych roboczych. W F2 sprawdzić wyścigi zapisów
  oraz starszy timer usuwający nowsze dane innej karty. Nie deklaruje się izolacji
  danych zgłoszeń między kartami.
- Druki wywołują oryginalne click; ponowne świadome kliknięcie może ponowić akcję
  CRM. Brak potwierdzenia końca pobrania, ochrona przed podwójnym pobraniem nie
  jest gwarantowana. Nie dodano arbitralnego debounce maskującego wynik operacji.
- Service worker ogranicza wiadomość do własnego rozszerzenia i karty w zakresie
  CRM. Manifest ma wyłącznie `storage`, bez nowych hostów i API. Automatyczne
  szablony w MAIN otrzymują boolean przez DOM; to ustawienie UI, nie granica
  autoryzacji wobec skryptów samej strony.

## Wyniki testów

Polecenie jednostkowe:

```powershell
node --test --test-isolation=none testy/logika.test.cjs testy/import.test.cjs testy/program.test.cjs testy/kalendarz.test.cjs testy/pusty-uczestnik.test.cjs
```

Wynik: **76/76 PASS**, przed poprawkami i po poprawkach.
`node --check` wszystkich produkcyjnych JS i testowych CJS: **30/30 PASS**.
Brak konfiguracji lint, typecheck i build; nie oznaczono ich PASS.

Testy przeglądarkowe: `node testy/<nazwa>.cjs`, ze zmienną `ASYSTENT_PLAYWRIGHT`
wskazującą istniejący lokalny pakiet. Uruchomiono kolejno wszystkie 12 skryptów:
**11 PASS, 1 nieudana próba MV3**. Istniejące testy odświeżyły obrazy podglądu
w katalogu `testy`. Nie udało się przywrócić kopii z tymczasowego katalogu procesu,
który nie był dostępny w kolejnym wywołaniu. Bez Git nie potwierdzono różnic
binarnych tych generowanych artefaktów względem stanu repozytorium.

| Skrypt | Wynik F1 | Uwagi |
| --- | --- | --- |
| przegladarka.cjs | PASS | Również nowe regresje odczytu i unieważniania; pierwotny kod nie przeszedł asercji globalnej zamiany |
| pusty-uczestnik.cjs | PASS | Partie i nowa regresja zmiany terminu; pierwotny kod nie zgłaszał utraty kontekstu |
| kalendarz.cjs | PASS | Przed korektą fixture FAIL w linii 41; po korekcie cały skrypt, bez zmian kalendarza |
| panel.cjs | PASS | Gesty, pamięć, viewport i 29 scenariuszy resize |
| diagnostyka.cjs | PASS | 14/14, w tym redakcja danych |
| import.cjs | PASS | Pola, ponowienie, AUTO, fuzzy, swap, cancel i timeout |
| hurtowy-import.cjs | PASS | Rotujący link Dodaj, częściowy błąd i wznowienie, historia i oczekujący import |
| rozpoznanie-importu.cjs | PASS | Dwa wiersze thead, colspan i import bez eventów tekstowych Dodaj wielu |
| program.cjs | PASS | Proxy druków, logo i generator na syntetycznym DOM |
| szablony.cjs | PASS | ON/OFF, ręczny wybór, Chosen, wymiana formularza i pamięć |
| wybor-klienta.cjs | PASS | Test adaptera, bez podłączenia produkcyjnego |
| mv3.cjs | NIEPOTWIERDZONE / exit 1 | Timeout 10 s oczekiwania na panel; dalsze asercje skryptu niewykonane |

Nie wykonano: zalogowanego CRM, zapisu/usuwania na serwerze, rzeczywistych druków,
sprawdzenia cache/odpowiedzi CRM, ręcznego instalowania rozszerzenia i pracy wielu
użytkowników/kart. Nie deklaruje się PASS tych scenariuszy.

## Decyzja o F2

Można rozpocząć lokalne prace F2 nad wskazanymi granicami operacji i drugim UI,
z zachowaniem regresji F1. Przed zmianami wpływającymi na kontekst trzeba potwierdzić
identyfikację karty i terminu oraz sposób odświeżania CRM. Gotowość F2 nie oznacza
gotowości do dystrybucji pracownikom: wymagana ręczna akceptacja MV3 w Chrome,
próby rzeczywistego CRM i ustalenie przyczyny starego licznika listy terminów.
