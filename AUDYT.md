# Audyt przed implementacją — 2026-10-02

## Źródła i zakres potwierdzenia

Przeczytano pełną dokumentację `Asystent_CRM_dokumentacja.md` z Downloads oraz wklejoną
specyfikację utworzenia wtyczki. Dokumentację skopiowano do projektu bez zmiany treści.
Katalog projektu był pusty; nie było AGENTS.md na dysku, starego kodu, repozytorium Git,
selektorów CRM, przykładów wiadomości ani plików testowych.
Zastosowano instrukcje AGENTS.md podane w rozmowie. Bez internetu i podagentów.

Nie wykonano migracji kodu v2/v3: dokumentacja opisuje zachowanie, ale nie zawiera implementacji.
Nie ma podstaw do twierdzenia, że zachowano nieznane historyczne selektory, formaty i algorytmy.
Minimalna struktura wynika z czterech działających części: logika uczestników, zgłoszenia,
obsługa DOM, panel. Brak frameworka, nieaktywnych modułów i kodu na przyszłość.
Polecenie utworzenia wtyczki stanowiło upoważnienie do implementacji w tym pustym katalogu.

## Macierz funkcji

| Funkcja / źródło | Zachowanie i zależności | Pamięć / DOM / stabilność | Decyzja i stan |
| --- | --- | --- | --- |
| Rdzeń v2/v3 | Panel prawy, zwijanie, status, alerty | Ustawienia local, Shadow DOM, jedna instancja | Nowa implementacja; sprawdzona lokalnie |
| Dynamiczne widoki v2/v3 | URL, aktualne widoczne nagłówki | MutationObserver z ograniczeniem częstotliwości, kontrola URL co sekundę | Nowa implementacja; brak mapy historycznych widoków |
| Nawigacja v2/v3 | Pięć celów opisanych w wymaganiach | Odczyt istniejących widocznych a[href], dokładny tekst i zakres adresu | Brak wymyślonych URL; brak celu lub duplikat blokuje skrót |
| Odczyt uczestników | Tabela i kolumny wskazane przez użytkownika | Wyłącznie załadowane widoczne wiersze, nagłówki lub ręczny wybór | Działający odczyt standardowych tabel; realny CRM niezweryfikowany |
| Normalizacja v2 | Tokeny, kolejność, wielkość liter | Czysta logika, Unicode NFC | Nowa implementacja; bez usuwania polskich znaków z dokładnego dopasowania |
| Levenshtein v2 | Literówki i sugestie | Jeden różny token, maks. 2 edycje i 25%; brak rozstrzygania remisów | Nowy zachowawczy próg, wymaga kalibracji na CRM |
| Porównanie faktycznej listy — nowe | Zgodne, możliwe, brakujące, nowe, całe wiersze | Wynik w pamięci; zmiana listy unieważnia oznaczenia | Zaimplementowano V1; bez zmian danych uczestników |
| Import listy v2/v3 | Wklejanie, tabulatory, opcjonalny e-mail | Parser i numery błędnych wierszy | Parser działa; zapis uczestników odłożony bez potwierdzonych formularzy |
| Tworzenie wierszy v2/v3 | Przycisk dodania, oczekiwanie na DOM, limit | Brak potwierdzonego przycisku i struktury pustych wierszy | Nieaktywne; potrzebny kod lub DOM |
| Domyślne dane v2/v3 | pracownik, 111111111 × 2, test@test.pl | Wymagania zapisane w źródle | Nie zmieniono wymagań; brak aktywnego importu i nieużywanych stałych |
| Przejście/wznowienie importu v3 | Potwierdzona zakładka i stan oczekującej operacji | Brak URL, selektora i semantyki wznowienia | Nieaktywne; nie wolno zgadywać |
| Import plikowy v2 | Picker pliku i rzeczywisty element input[type=file] | W MV3 zależny od gestu użytkownika i konkretnego formularza | Nieaktywne, osobna weryfikacja |
| Importer maila v2 | Pola szkolenia, osoby, firmy i zgód | Jawne etykiety/sekcje, normalizacja, podgląd | Nowy parser; historyczny szablon i formaty niezweryfikowane |
| Autofill zgłoszenia v2 | Najlepsze dopasowanie label/id/name/kontenera | Widoczne edytowalne pola, ręczne zatwierdzenie mapowania | Zaimplementowany bez sztywnych selektorów CRM; sprawdzony lokalnie |
| Autofill klienta v2 | Firma, adres, kontakty, NIP, osoba | Te same zabezpieczenia, brak submit | Zaimplementowany; właściwy formularz wskazuje użytkownik |
| NIP v2 | Normalizacja, walidacja, wyszukanie i uruchomienie wyszukiwania | Brak starego algorytmu i selektora wyszukiwania | Format i wpisanie przez mapowanie działają; wyszukiwanie i suma kontrolna nieaktywne |
| Wyszukiwanie szkolenia v2 | Pierwsze 5 słów / cały tytuł, typ i data od | Brak rzeczywistych pól, opcji typu i przycisku | Nieaktywne; potrzebny stary kod lub DOM |
| Szkolenie Z v2 | Zamknięte, jutro, ograniczony retry | Brak potwierdzonego widoku i wartości opcji | Nieaktywne; nie zmieniamy przypadkowego formularza |
| Lista osób z firmy v3 | Firma przypisana do uczestnika, grupowanie i import | Brak kolumny firmy i relacji rekordów | Nieaktywne; wymaga rzeczywistej struktury |
| Osoba zgłaszająca v3 | Odczyt źródła/statusu, potwierdzenie, ustawienie F | Brak znaczenia statusu i odpowiednich kontrolek | Nieaktywne; żadnych automatycznych zmian statusów |
| Historia v3 | Czas, firma/NIP, osoby, zmiany statusu | Local, 50 wpisów, czyszczenie | Węższa nowa historia: daty i liczby; brak niepotrzebnej retencji danych osób |
| Pamięć v2/v3 | Ustawienia i dane robocze po odświeżeniu | Local, dane zgłoszenia wygasają po 2h, usuwane w panelu / kolejnym uruchomieniu | Zaimplementowano bez synchronizacji i serwera |
| Późniejsze modyfikacje — nowe | Popraw, zamień, dodaj/usuwaj uczestnika | Wymagają osobnego zadania i sprawdzonych formularzy | Celowo poza aktywnym V1, bez atrap przycisków |

## Walidacja

- Składnia `uczestnicy.js`, `zgloszenia.js`, `dom.js`, `panel.js`: poprawna w Node.js.
- Manifest: poprawny JSON MV3, jedynie `storage`, wyłącznie podany zakres CRM, wszystkie deklarowane pliki istnieją.
- 19/19 testów logiki: przykładowy scenariusz, kolejność, wielkość liter, tabulatory, spacje, błędy wierszy, duplikaty, podobne nazwiska, wiele kandydatur, polskie znaki, limit, brak zmiany wejścia, normalizacja i niejednoznaczny mail.
- Lokalny Chrome 154 na syntetycznym DOM: kolory całych wierszy i podsumowanie; jedna instancja panelu; ponowne porównanie i usunięcie starych oznaczeń; dynamiczna zmiana tabeli i URL; zwijanie i pamięć po odświeżeniu; bezpieczne przypisania i brak submit; select/checkbox; ochrona zmian po podglądzie; niejednoznaczna nawigacja; odtworzenie panelu; odrzucenie pustej/błędnej listy; brak wyjątków JavaScript.
- `testy/podglad.png` obejrzano wizualnie: panel po prawej, czytelne pola i oznaczenia wierszy; jego treść ma własne przewijanie.
- Test skryptów korzysta z imitacji chrome.storage i nie potwierdza sam w sobie zainstalowania rozszerzenia.
- Rzeczywista próba załadowania katalogu przez `--load-extension` w tymczasowym profilu zainstalowanego Chrome 154: nieudana — panel nie pojawił się w czasie 10 sekund. Nie potwierdzono automatycznego ładowania MV3 ani rzeczywistego chrome.storage. To osobny wynik od udanych testów skryptów. Ręczne „Załaduj rozpakowane” pozostaje do weryfikacji.

## Granice gotowości i następny krok

Nie odwiedzano CRM i nie potwierdzono jego rzeczywistych URL poza podanym zakresem,
DOM, selektorów, paginacji, dokładnego odcienia SEMPER green, zachowania formularzy
po zdarzeniach ani zgodności z Pomagierem. Nie można jeszcze uznać funkcji za produkcyjnie
gotowe zgodnie z kryterium dokumentacji.

Załaduj katalog ręcznie w Chrome i sprawdź panel oraz wybraną tabelę na CRM.
Jeżeli tabela ma nietypową strukturę, zbierz raport według `DIAGNOSTYKA_CRM.md`; nie przekazuj pełnego HTML.
Do pozostałej migracji potrzebne są skrypty Pomagier CRM v2.1/v3.0 oraz przykładowy mail
zgłoszeniowy. Pozwoli to potwierdzić adresy, selektory, formaty i bezpiecznie włączyć import.

## Etap diagnostyczny — 2026-10-02

Dodano `diagnostyka.js` i warunkową sekcję panelu z lokalnym przełącznikiem, analizą oraz
kopiowaniem raportu JSON. Raport zbiera strukturę tabel, formularzy, kontrolek, etykiet i widocznej
nawigacji, zamaskowany pathname oraz stan obserwatora. Nie zmienia pól ani nawigacji.
Nieznane teksty, identyfikatory i segmenty adresów są redagowane; pozostaje ścisły słownik
interfejsu i nazw technicznych. Słownik redakcji nie stanowi potwierdzonych selektorów CRM.
Logi mają poziomy DEBUG/INFO/WARN/ERROR, ograniczenie powtórzeń do 2 sekund i nie eksportują
treści błędów CRM. Obserwator nie loguje pojedynczych mutacji.

Walidacja: składnia wszystkich JS/CJS poprawna; 19/19 dotychczasowych testów logiki;
14/14 nowych scenariuszy diagnostyki; dotychczasowy test przeglądarkowy przeszedł,
rozszerzony o pamięć trybu diagnostycznego. Próba MV3 przez flagi Chrome ponownie zakończyła
się brakiem panelu po 10 sekundach. Ręczne załadowanie rozszerzenia w Chrome nadal wymaga
weryfikacji użytkownika. Nie wykonano połączenia z prawdziwym CRM ani instalacji zależności.

Inspektor kliknięć pominięto ze względu na nieznaną obsługę zdarzeń CRM i brak gwarancji
zablokowania jego akcji. Instrukcja, checklista i ograniczenia redakcji: `DIAGNOSTYKA_CRM.md`.

## Uzupełnienie zakresowe 2026-10-07

Nie wykonywano ponownego audytu projektu. Historyczna macierz powyżej opisuje
stan wcześniejszych etapów. Aktualny stan dwóch zadań (pasek pod tabelą i import)
oraz migracji uczestników opisuje README.md, sekcja „Integracja druków i migracja
uczestników”. Dodano proxy oryginalnych kontrolek z fail-safe oraz rozszerzono
istniejący parser/importer i potwierdzony adapter Dodaj wielu. Rzeczywiste druki,
karta z logo, pozycja logo, kontekst szkolenia i grupowanie po firmie pozostają
do weryfikacji. Katalog roboczy nie zawiera .git — historia zmian niedostępna.

Weryfikacja 2026-10-07: 42/42 testy jednostkowe i dziewięć skryptów przeglądarkowych PASS; kalendarz.cjs FAIL w linii 41; mv3.cjs timeout. Składnia 29 plików poprawna. Szczegóły i brak poleceń lint/typecheck/build w README.md.
