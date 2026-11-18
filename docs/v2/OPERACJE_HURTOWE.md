# F4 — bezpieczne operacje hurtowe

Data: 2026-10-16. Wynik: **PARTIAL** — testy lokalne i prawdziwe API Chrome MV3
potwierdzone; zachowanie produkcyjnego CRM i jego zapisu serwerowego niebadane.
Nie wykonywano zapisów na produkcyjnym CRM, commitów ani push.

## Stan wejściowy i inwentaryzacja

Praca na aktualnych plikach po F1–F3, bez nowych importerów i zmian parsera.
Katalog roboczy nie zawiera `.git`: `git status --short` zwraca „not a git
repository”. Nie można potwierdzić gałęzi ani porównać zmian z commitem.
Nie inicjowano repozytorium i nie resetowano plików.

| Mechanizm | Istniejące źródło | Stan i zakres F4 |
|---|---|---|
| Analiza i porównanie | `uczestnicy.js`: `ocenImport`, `podsumujOcenyImportu` | Zachowane; wspólne oceny dla podglądu i importu |
| Dodawanie hurtowe | `panel.js`: `importujUczestnikow`; adaptery `dom.js` | Zachowane; wzmocniona blokada, postęp i obsługa niepewnej odpowiedzi |
| Pomijanie istniejących | Ocena aktualnej tabeli i pamięć nazw dla obiektu tabeli | Zachowane; ponowny odczyt przed każdym rekordem |
| Edycja inline | Podgląd importu w `panel.js` | Zachowana; przelicza istniejące oceny i liczniki |
| Zamiana imienia/nazwiska | Istniejące operacje pojedyncze i zbiorcze | Zachowane; zmieniony częściowy rekord blokuje wznowienie |
| Anulowanie | Wspólna flaga kontrolera i oczekiwania na wiersze | Rozszerzone na puste partie i zdarzenie ukrycia karty |
| Wznowienie zwykłego importu | Rezerwacja wiersza i wartości początkowe pól | Zachowane; uzupełnia ten sam rekord po sprawdzeniu kontekstu i pól |
| Puste partie | `dom.js`: `wstawPustegoUczestnika` | Istniało 1–200; obecnie 1–100, domyślnie 1, z postępem i anulowaniem |
| Dwa tryby panelu | Kontroler F2, `kontroler-panelu.js`, `tlo.js`, `sidepanel.js` | Jeden kontroler i blokada operacji konkretnego dokumentu; bez nowego silnika |

## Kontrola przed startem

Podgląd przedstawia liczbę pozycji wejściowych, gotowych, pomijanych,
wymagających sprawdzenia oraz potencjalnych duplikatów. Korzysta z istniejących
ocen, również po edycji i zamianie pól.

- Pomijane = istniejące w CRM + duplikaty listy + ręcznie pominięte.
- Wszystkie = gotowe + pomijane + wymagające sprawdzenia.
- Potencjalne duplikaty = duplikaty listy + możliwe dopasowania. To wskaźnik
  dodatkowy, nakładający się na powyższe kategorie; nie dodajemy go do sumy.
- Niepotwierdzone kolejności, błędne rekordy i niezatwierdzone dopasowania nie
  trafiają do importu. Przekroczenie limitu parsera blokuje całą operację.
- Przy starcie i przed wpisaniem kolejnego rekordu odczytywany jest aktualny CRM.
  Zmieniona ocena zatrzymuje partię; nie zgłasza już pełnego sukcesu po pominięciu.

## Model postępu i znaczenie wykonania

`statusy.js`: `modelPostepu` i `opisPostepu` stanowią wspólne źródło modelu
używanego przez kontroler, oba widoki i bezpieczny raport serwisowy.

Model zawiera: `stan`, `etap`, `razem`, `wykonane`, `pozostalo`, `bledy`,
`zapisSerwera`. Etapy: `kontrola`, `wiersze`, `pola`, `weryfikacja`.
Stany obejmują oczekiwanie (`oczekujacy`), pracę (`trwa`), zakończenie
(`zakonczony`), anulowanie (`anulowany`), zatrzymanie (`zatrzymany`),
częściowe wykonanie (`czesciowy`) i błąd (`blad`), a także bezczynność i podgląd.

`wykonane` oznacza kompletne rekordy z potwierdzonymi wartościami pól w DOM.
Nie oznacza liczby kliknięć „Dodaj” ani zapisów serwera. `pozostalo = razem -
wykonane`; błędy oznaczają wykryte błędy operacji, nie liczbę błędnych osób.
Niepełne wykonanie nie może otrzymać w modelu stanu `zakonczony`.
Po wznowieniu licznik dotyczy bieżącej próby, a wcześniejsze kompletne rekordy
są pomijane na podstawie CRM i pamięci kontrolera.

`zapisSerwera` pozostaje `niepotwierdzony`. Komunikat końcowy nakazuje sprawdzenie
i ręczny zapis w CRM. Nie dodano wywołania submit, żądań sieciowych ani
automatycznego zatwierdzania formularza. Wspólny postęp i przycisk Anuluj są
dostępne także bez wcześniejszego otwarcia podglądu zwykłej listy.

## Zabezpieczenia i wznowienie

1. Blokada `importTrwa` jest zajmowana przed wznowieniem częściowego rekordu.
   Zwykły import i puste partie korzystają z tej samej blokady i blokowania
   kontrolek; zmiana trybu prezentacji nie uruchamia nowego kontrolera.
2. Oba warianty korzystają z istniejącego `dodajWierszImportu` i centralnego
   obserwatora. Usunięto drugi, nieużywany mechanizm oczekiwania pustych partii.
3. Natywne kliknięcie „Dodaj” pozostaje niepotwierdzone do wykrycia dokładnie
   jednego nowego widocznego wiersza. Timeout, anulowanie lub nieoczekiwana zmiana
   nie pozwalają bezmyślnie kliknąć ponownie w tej samej tabeli. Późny pojedynczy
   wiersz może odblokować kontynuację po ponownym sprawdzeniu; nie powiela kliknięcia.
4. Niepotwierdzony wynik wymaga sprawdzenia formularza. Przy braku odpowiedzi
   albo wielu nowych wierszach nie oferujemy automatycznego odblokowania.
   Odświeżenie jest dopuszczalne po ręcznym wyjaśnieniu wyniku, z uwzględnieniem
   utraty niezapisanych danych CRM.
5. Zwykłe wznowienie sprawdza dokument, termin, tabelę, listę, kolejność, nazwy
   i wartości pól. Rezerwacja zapobiega użyciu częściowego wiersza dla innej osoby.
   Nie nadpisuje ręcznej zmiany częściowego rekordu.
6. Zmiana kontekstu lub ukrycie karty zatrzymuje kolejne działania. Router F2
   nadal odrzuca polecenia ze starej sesji, innej karty i nieaktualnego formularza.
   Trwające kliknięcie natywne może jeszcze utworzyć pusty wiersz po anulowaniu.

## Puste partie

Pole „Liczba pustych uczestników”: liczba całkowita 1–100, domyślnie 1.
Enter i przycisk uruchamiają tę samą funkcję. Walidacja działa także w adapterze.
Imię pozostaje dokładnie 46 podkreśleniami, nazwisko jedną surową spacją,
e-mail jest pusty. Zwykły parser imion i nazwisk nie bierze w tym udziału.

Adapter najpierw zbiera wolne wiersze i tworzy brakujące natywnym mechanizmem CRM;
dopiero potem uzupełnia całą partię. Nie wykorzystuje wierszy z ręcznymi danymi
ani już przygotowanymi technicznymi uczestnikami. Po anulowaniu tworzenia
wierszy można ponowić żądaną liczbę, wykorzystując pozostawione puste wiersze.
Po sukcesie następne kliknięcie oznacza nową, świadomie zamówioną partię.

Przy błędzie wpisywania adapter próbuje przywrócić wcześniejsze wartości.
Potwierdza przywrócenie odczytem pól. Jeśli tego nie potwierdzi lub kontekst się
zmienił, blokuje następne partie i zwykły import w tej tabeli, wymagając kontroli
ręcznej. Licznik pustej partii pozostaje 0 do potwierdzenia kompletnej partii;
nie oznacza to braku częściowo wpisanych pól przy niepewnym błędzie.
Etap wpisywania i weryfikacji jest synchroniczny; anulowanie działa między
oczekiwaniami na wiersze, nie przerywa pojedynczego natywnego settera.

## Testy wykonane lokalnie

Node 24.17.0, zainstalowany Chrome 155.0.8059.40, Playwright z lokalnego runtime.
Adres CRM w testach przechwycono i obsłużono syntetycznym HTML; sieć zablokowano.
Test MV3 ładuje rzeczywiste rozszerzenie i otwiera natywny panel Chrome;
nie zastępuje API `sidePanel` atrapą DOM.

| Scenariusz | Wynik i dowód |
|---|---|
| 1 uczestnik | PASS, `hurtowy-import.cjs`: wykorzystanie pustego wiersza, zero dodatkowych kliknięć |
| 10 uczestników | PASS: 10 rekordów, 9 natywnych kliknięć; podwójne uruchomienie nie podwaja partii |
| 50 uczestników | PASS: 50 rekordów, 49 kliknięć; końcowo pozostało 0, zapis serwera niepotwierdzony |
| 100 pustych | PASS, `pusty-uczestnik.cjs`: 100 dokładnych rekordów; dodatkowo partie 1/5/10/20/50 i zachowanie 10 istniejących przy dodaniu 50 |
| Duplikaty i niepełne dane | PASS: dokładne istniejące, fuzzy, powtórzenia i niepełny wiersz nie są niejawnie dodawane |
| Edycja i zamiana | PASS: liczniki po edycji, obie kolejności, odrzucenie zmienionej nazwy częściowego rekordu |
| Anulowanie i wznowienie | PASS: zwykły import i pusta partia; brak dodatkowego rekordu przy wznowieniu |
| Podwójne kliknięcie | PASS: zwykłe partie 10/50, puste 5 oraz natywny panel boczny |
| Zmiana panelu w trakcie importu | PASS, `tryby-mv3.cjs`: jedna operacja, 50 osób i 49 kliknięć, zero submit, stan zachowany |
| Brak odpowiedzi CRM | PASS: timeout adaptera, ponowienie bez dodatkowego kliknięcia, rozpoznanie późnego wiersza; model pokazuje etap i niewykonaną część |
| Zmiana oceny w toku | PASS: wymuszona zmiana oceny drugiego rekordu zatrzymuje na 1/2 zamiast fałszywego sukcesu; jawne wznowienie kończy w dwóch wierszach |
| Awaria pól pustej partii | PASS: przywrócenie całej partii oraz osobno blokada ponowienia przy niepotwierdzonym przywróceniu |
| Zmiana terminu | PASS: syntetyczna zmiana adresu podczas oczekiwania nie wpisuje danych do zachowanej tabeli |
| Karty, reload, utrata Port | PASS w rzeczywistym MV3: router blokuje stary kontekst, odtwarza stan właściwej karty, nie wysyła polecenia do innej |
| Ukrycie karty podczas importu | PASS dla jawnie symulowanego `visibilitychange` i `visibilityState`; PARTIAL dla fizycznego przełączenia karty w trakcie operacji — Chrome headless nie zmienił widoczności dokumentu |
| Brak automatycznego zapisu | PASS: liczniki submit pozostają 0; raport nie potwierdza zapisu serwera |

Wykonano **88/88 testów jednostkowych**: `logika.test.cjs`, `import.test.cjs`,
`program.test.cjs`, `kalendarz.test.cjs`, `pusty-uczestnik.test.cjs`,
`tryby.test.cjs`, `statusy.test.cjs`.

Wykonano **13/13 skryptów przeglądarkowych**: `przegladarka.cjs`, `panel.cjs`,
`diagnostyka.cjs` (14 przypadków), `import.cjs`, `hurtowy-import.cjs`,
`pusty-uczestnik.cjs`, `rozpoznanie-importu.cjs`, `program.cjs`, `kalendarz.cjs`,
`szablony.cjs`, `wybor-klienta.cjs`, `mv3.cjs`, `tryby-mv3.cjs`.
Kontrola `node --check`: **36/36 plików JS/CJS**.

## Ograniczenia i kontrola w CRM

- Nie potwierdzono zapisu serwerowego, opóźnień ani aktualnych skryptów
  produkcyjnego CRM. Wymagana kontrola ręczna na środowisku testowym.
- Odświeżenie dokumentu kończy działanie starego kontrolera. Nie uruchamia importu
  automatycznie. Pamięć rezerwacji, niepewnych kliknięć i częściowych pól jest
  ulotna; nie istnieje trwała gwarancja idempotencji po reload ani rozpoznanie
  technicznych uczestników między dokumentami. Przed nowym startem trzeba
  sprawdzić faktyczny formularz. Nie dodano trwałego dziennika danych osobowych.
- Istniejący import oczekujący zachowuje dotychczasowe TTL 2 h i jawne Kontynuuj;
  nie jest automatycznym odtwarzaniem trwającej operacji. Zapis historii nadal
  zawiera liczniki, z limitem 50; diagnostyka zachowuje redakcję F3.
- Porównanie dotyczy widocznego DOM. Ukryte rekordy, paginacja, duplikaty po
  stronie serwera i licznik na liście terminów wymagają sprawdzenia w CRM.
- Fizyczne przełączanie kart w trakcie operacji trzeba dodatkowo sprawdzić
  w zwykłym oknie Chrome. Nie przedstawiamy symulacji widoczności jako tego testu.
- Nie zmieniono parserów, końcowego zapisu CRM, uprawnień manifestu ani
  architektury dwóch trybów. Nie dodano API, integracji ani zewnętrznych usług.
