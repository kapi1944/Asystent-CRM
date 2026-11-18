# Słowniki PESEL — audyt i wdrożenie, 23.10.2026

## Audyt istniejącego importu

`uczestnicy.js` jest wspólnym parserem tekstu, CSV/TSV, tabel HTML i treści wklejanej
z wiadomości. `parsujListe` odtwarza strukturę i nagłówki, `rozwiazListe` ustala pola,
`ocenImport` blokuje błędy, duplikaty, niepewną kolejność i dopasowania przybliżone.
`panel.js` obsługuje podgląd, edycję inline, ⇄ oraz import hurtowy; oba panele
korzystają z tych samych operacji. Adapter formularza CRM pozostaje bez zmian.

Przed zmianą parser miał ręczny zestaw 22 imion, nie miał słowników nazwisk ani
statystyk. Większość 75% listy mogła potwierdzać nieznane rekordy. Ta reguła została
usunięta: orientacja pozostałych osób nie jest dowodem podziału konkretnej osoby.
Nie znaleziono produkcyjnego pobierania danych z BazaImion.pl ani scrapingu.
Nie powstał drugi parser.

## Źródła

Wyłącznie Ministerstwo Cyfryzacji:

- [Imiona osób żyjących, zbiór 1667](https://dane.gov.pl/pl/dataset/1667).
- [Nazwiska osób żyjących, zbiór 1681](https://dane.gov.pl/pl/dataset/1681).

W dniu weryfikacji najnowsze odpowiednie CSV miały datę danych **20.01.2026**.
Warunki obu zbiorów: **CC0 1.0**, bez dodatkowych warunków w metadanych portalu.
Pobrano wyłącznie CSV oraz niewielkie metadane JSON API; bez JSON-LD i scrapingu.

| Rodzaj | ID zasobu | Wiersze CSV |
| --- | --- | ---: |
| Pierwsze imiona męskie | 1159669 | 46 202 |
| Pierwsze imiona żeńskie | 1159670 | 28 786 |
| Drugie imiona męskie | 1159921 | 16 056 |
| Drugie imiona żeńskie | 1159922 | 12 030 |
| Nazwiska męskie, ogólnopolskie | 1148808 | 408 182 |
| Nazwiska żeńskie, ogólnopolskie | 1148811 | 420 082 |

Wersja źródeł: `2026-01-20-038a0861f016`. Pełne adresy, daty, licencje, schematy,
liczby wierszy, sumy wystąpień i SHA-256 zapisano w `slowniki-pesel-zrodla.json`.
Oryginalne CSV i metadane pozostają w `dane-pesel/WERSJA/`, poza paczką rozszerzenia.

Portal pomija pojedyncze wystąpienia i osoby zmarłe. Słownik nie jest kompletnym
wykazem dopuszczalnych nazw. Brak hasła nie oznacza błędu danych uczestnika.
W drugich imionach pominięto jedynie znaczniki techniczne `-` i `BRAK`
(po dwa wiersze na plik); nie odrzucono żadnych haseł z powodu rzadkości.

## Budowanie i aktualizacja

Wymagany Node.js; sprawdzono na 24.17.0. Polecenia uruchamiaj w katalogu projektu.

```powershell
# Jedyny etap sieciowy: odczyt portalu i pobranie najnowszych sześciu CSV.
node narzedzia/przygotuj-slowniki-pesel.cjs aktualizuj

# Podstaw wersję wypisaną przez poprzednie polecenie. Dalsze etapy są lokalne.
node narzedzia/przygotuj-slowniki-pesel.cjs buduj 2026-01-20-038a0861f016
node narzedzia/przygotuj-slowniki-pesel.cjs aktywuj 2026-01-20-038a0861f016
```

`aktualizuj` sprawdza wszystkie strony katalogu zasobów, wybiera najnowszy jednoznaczny
CSV każdej kategorii, odrzuca województwa i wymaga spójnej daty danych. Zmiana licencji
lub dodatkowych warunków zatrzymuje pobieranie do czasu sprawdzenia kodu narzędzia.
Przed pobraniem CSV odczytuje schemat kolumn i pełną liczbę wierszy przez API
`resources/ID/data?page=1&per_page=1`; sprawdza też deklarowany rozmiar pliku.
Po pobraniu porównuje rozmiar, schemat i liczbę rekordów z portalem, waliduje UTF-8,
cytowanie CSV, statystyki i kompletność. Wylicza własny SHA-256 do późniejszego
odtwarzania; nie jest to niezależny podpis wydawcy.

`buduj` weryfikuje zachowane CSV i generuje indeks do katalogu danej wersji.
Normalizacja: NFC, małe litery, białe znaki i łączniki. Polskie znaki pozostają
znaczące. Powtarzające się klucze są scalane, liczby wystąpień sumowane oddzielnie
dla pierwszych imion, drugich imion i nazwisk. Kolumna płci nie trafia do indeksu.

`aktywuj` uruchamia pełną regresję jednostkową i pomiary na kandydacie, porównuje
skuteczność z dotychczas aktywną wersją, a przy niepowodzeniu przywraca poprzedni
indeks. Pierwsze wdrożenie porównuje z podręcznym słownikiem przy tych samych regułach
parsera. Zmiany nie są aktywowane samym pobraniem danych.

Przed kolejnym wydaniem uruchom również testy Chrome `testy/import.cjs`,
`hurtowy-import.cjs`, `tabela-uczestnikow.cjs`, `wklejanie.cjs`, `mv3.cjs`
oraz `rozpoznanie-importu.cjs` (z lokalnym Playwright). Narzędzie
`narzedzia/przygotuj-wydanie.ps1` dodatkowo przebudowuje indeks offline,
sprawdza zgodność sum i uruchamia regresję oraz pomiary. Nie pobiera nowych danych.
Do paczki dołącza tylko indeks, jego obsługę, metadane i tę instrukcję.

Starsze katalogi `dane-pesel/WERSJA/` pozostają dostępne. Odtworzenie:

```powershell
node narzedzia/przygotuj-slowniki-pesel.cjs przywroc POPRZEDNIA_WERSJA
```

Przywracanie również wymaga integralności CSV, przejścia testów i zerowej liczby
błędnych potwierdzeń w zestawie pomiarowym; porównuje skuteczność z punktem
odniesienia, aby umożliwić świadome wycofanie nowszego słownika. Zachowaj też
wcześniejszą paczkę rozszerzenia z odpowiadającą jej wersją kodu.

## Rozpoznawanie i pamięć

Ręczny wybór kolejności i jawne nagłówki mają pierwszeństwo. Potwierdzone, dokładne
pola CRM mogą rozstrzygnąć zgodną tożsamość; fuzzy nie rozstrzyga kolejności.
Etap podstawowy używa struktury listy i pierwszych imion. Rozszerzenie sprawdza
nazwiska, drugie imiona i możliwe granice pól w tym samym parserze. Nazwiska są
używane również wcześnie, gdy pozwala to wykryć konflikt lub lepiej podzielić nazwę.

Jedna kandydatura słownikowa może rozstrzygnąć rekord. Wiele kandydatur pozostaje
niepotwierdzonych niezależnie od popularności. Przykład: `Anna Maria Nowak` ma
również rzadką interpretację z nazwiskiem `Anna` i drugimi imionami `Maria Nowak`.
`Adam Marek` pozostaje do decyzji. Statystyki są dowodem diagnostycznym kandydatur;
nie służą do określania płci ani automatycznego wygrywania remisu.

Indeks używa prefiksów dwuznakowych i liczników w podstawie 36. Skrypt z zapisanymi
łańcuchami jest dołączony do rozszerzenia i ładowany lokalnie z content scripts.
Mapy wyszukiwania powstają dopiero przy użyciu danego prefiksu; cały indeks nazwisk
nie jest dekodowany przy uruchomieniu. Nie ma dodatkowych żądań sieciowych,
uprawnień, aktualizacji podczas importu ani inicjalizacji płatnego API.

## Pomiary i weryfikacja

Źródłowe CSV: **13 140 014 B**. Prosty JSON zawierający wszystkie klucze i statystyki:
**12 628 365 B**. Wynik po optymalizacji: **8 435 154 B** (około 33,2% mniej),
gzip: **2 880 202 B**. Gzip jest miarą porównawczą; rozszerzenie ładuje plik JS.
Indeks obejmuje **80 087 imion** oraz **598 476 nazwisk**. Limit narzędzia: 16 MB
na indeks i 25 MB na pojedyncze pobranie. Przekroczenie przerywa przygotowanie.

`testy/pesel-pomiary.cjs` mierzy inicjalizację, zimną i rozgrzaną analizę 500 osób,
pamięć procesu V8, poprawne decyzje, błędne potwierdzenia i niejednoznaczności.
Zapisuje raport w `dane-pesel/WERSJA/pomiary.json`; rozmiary są w `rozmiary.json`.
Można porównać dwie wersje przez podanie ich identyfikatorów jako kolejnych argumentów.

Ostatni zapisany pomiar Node/V8 na tym komputerze: inicjalizacja około 108 ms, pierwsza
lista 500 osób około 234 ms, mediana kolejnych analiz około 43 ms. Przyrost sterty
po inicjalizacji około 30,8 MB, po analizie około 42,3 MB. Pełne dekodowanie nazwisk
wymagałoby dodatkowo około 74 MB i 941 ms; w badanej liście odczytano 10 z 1294
prefiksów nazwisk. Dlatego pozostawiono dekodowanie na żądanie.

W syntetycznym zestawie 23 przypadków uzyskano 23 poprawne decyzje, 19 potwierdzeń,
4 wymagające decyzji i 0 błędnych potwierdzeń. Punkt odniesienia z dawnym małym
słownikiem przy aktualnych regułach: 9 poprawnych decyzji i 18 niejednoznaczności.
To porównanie zakresu słownika, a nie pomiar historycznego wydania ani estymacja
skuteczności na danych produkcyjnych. Czas i pamięć są zależne od środowiska.

Przeszło 149 testów jednostkowych oraz testy Chrome: import, import hurtowy,
tabela uczestników, wklejanie i oba panele, MV3, rozpoznanie formularza importu
oraz ogólna regresja przeglądarkowa (`przegladarka.cjs`). Testy wstrzykują zależności
słowników w kolejności zgodnej z manifestem.
Obejmują zachowanie e-maili, ręcznej kolejności, inline, ⇄, duplikatów i dodawania
hurtowego. Testy korzystają z lokalnych modeli CRM i nie zapisują produkcyjnych danych.

Uczestnicy nie trafiają do plików słowników ani do portalu. Ocena importu nie zmienia
listy CRM. Nie zmieniono mechanizmu zapisu ani zabezpieczeń przed nadpisywaniem;
niejednoznaczne rekordy nadal wymagają decyzji użytkownika.
