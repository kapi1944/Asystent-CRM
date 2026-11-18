# Naprawa odczytu uczestników — 19.10.2026

## Przyczyna i zakres

W `dom.js`, funkcja `odczytajUczestnikow` bezwarunkowo odrzucała wielowierszowy
`thead` i nagłówki z `colspan`/`rowspan`, poza formularzem Dodaj wielu. Stąd
komunikat „Wymaga osobnego adaptera CRM”. Wybór ręczny nie usuwał tej blokady.
Nagłówki i dane były mapowane według surowego indeksu `cells`, więc samo usunięcie
blokady mogłoby przypisać dane do niewłaściwych kolumn.

W `panel.js` automatyczne rozpoznawanie dotyczyło jedynie formularza Dodaj wielu.
Wybór listy zależał od tożsamości obiektu DOM; wymiana tabeli unieważniała wybór.
Aktualizacja danych usuwała podgląd zamiast ponownie go wczytywać.

Nie był dostępny produkcyjny DOM zgłoszonej tabeli. Przyczyny są potwierdzone
w kodzie; zgodność konkretnego widoku produkcyjnego pozostaje do sprawdzenia.
Katalog roboczy nie zawiera metadanych Git. Nie wykonywano resetu ani push.

## Zmiany

- `dom.js`: lokalna siatka logiczna uwzględnia scalenia, także `rowspan="0"`,
  i granice sekcji tabeli. Ukryte kolumny zachowują miejsca; ukryte wiersze nie
  stają się uczestnikami. Obsługiwane są nagłówki TH/TD, grupy nagłówków, puste
  etykiety i zagnieżdżony HTML. Wiersz akcji „Kopiuj” istniejącego formularza
  nie zastępuje etykiet kolumn. Czytanie nie zapisuje danych w CRM.
- `panel.js`: automatyczny wybór jednej listy, status odczytu, ponowienie,
  automatyczne odświeżanie podglądu. Ręczny wybór ma pierwszeństwo i jest
  odtwarzany po AJAX wyłącznie przy jednej zgodnej sygnaturze ID + kolumn.
  Sygnatura pozostaje w pamięci bieżącego widoku, jest kasowana po zmianie URL
  lub zgłoszonej zmianie kontekstu. Nie zapisuje numeru tabeli w ustawieniach.
- Obserwator filtruje zmiany dotyczące tabel i istniejących funkcji formularzy,
  nawigacji oraz akcji. Zachowuje wykluczenie panelu i własnych klas. Debounce
  wynosi 300 ms; odczyt reaguje również na `input`/`change`. Obserwatory są
  odłączane przy `pagehide` i przywracane po powrocie z pamięci stron przeglądarki.
- `diagnostyka.js`: istniejący raport zawiera adapter, rozpoznany typ, logiczne
  kolumny numerowane od 1, wynik próby i kategorię odmowy. Nieznane nagłówki są
  redagowane; raport nie zawiera rekordów osób ani surowych błędów z danymi.
- `testy/odczyt-uczestnikow.cjs`: nowe przypadki odczytu i integracji panelu.
- `testy/przegladarka.cjs`: oczekiwania dostosowane do automatycznego wyboru
  po zmianie widoku i automatycznej aktualizacji listy po usunięciu/ukryciu wiersza.

## Rozpoznawanie i model

Lista wymaga jednoznacznych kolumn Imię/Nazwisko oraz kontekstu Uczestnicy
w nagłówku/aktywnej zakładce albo co najmniej dwóch charakterystycznych nagłówków
z opisanego widoku CRM. Numer tabeli i liczba rekordów nie decydują o wyborze.
Kilku kandydatów wymaga ręcznego wskazania. Dedykowany odczyt pozostaje wewnątrz
dotychczasowego modułu DOM; nie dodano bibliotek ani selektorów produkcyjnych.

Wynik zachowuje istniejący model osoby i kolejność CRM. Opcjonalne dane są
w `daneCRM`: firma, hotel, stanowisko, kierownik, materialy, kontakt, status.
Brak tych kolumn nie blokuje odczytu. Rzeczywiste powtórzenia nazw pozostają
osobnymi wierszami; kolejne odczyty zastępują podgląd i nie dopisują duplikatów.

Scalenia techniczne są dozwolone. Współdzielone między wierszami imię/nazwisko,
brak komórki osoby lub komórka osoby obejmująca kilka kolumn wymagają sprawdzenia
mapowania. Nakładające się komórki są błędem siatki. Limit 500 osób pozostaje.
Import do scalonych wierszy nadal jest blokowany: rozszerzenie odczytu nie
upoważnia do zapisu przez surowe indeksy istniejącego importera.

## Weryfikacja lokalna

Testy przeglądarkowe używają syntetycznego DOM i przechwytują żądania;
rozwiązywanie domen jest wyłączone. Nie korzystano z internetu.

- `node --test testy/*.test.cjs`: 115/115.
- `odczyt-uczestnikow.cjs`: standardowe TH/TD, wielopoziomowe nagłówki, colspan,
  rowspan i rowspan=0, ukryte/techniczne kolumny, inna kolejność, 0/8/50 osób,
  podsumowania i szablony, niejednoznaczne dane, kilka tabel, wybór ręczny,
  wymiana i zmiana indeksu tabeli, dodanie/usunięcie/edycja, zmiana terminu,
  ponowienie, redakcja diagnostyki, odłączenie/przywrócenie obserwatora.
  Zrekonstruowano podane 10 nagłówków: 8 osób, Imię = 4, Nazwisko = 5.
- `rozpoznanie-importu.cjs`, `import.cjs`, `hurtowy-import.cjs`: zaliczone,
  w tym potwierdzony w repozytorium dwuwierszowy nagłówek Dodaj wielu,
  import 1/10/50 osób, korekty, duplikaty, anulowanie i brak zapisu formularza.
- `diagnostyka.cjs`: 14/14; `przegladarka.cjs`: zaliczony.
- `mv3.cjs`: Chrome wczytał rzeczywiste rozszerzenie MV3 z izolowanym content
  scriptem i chrome.storage, bez połączenia z produkcją.
- Paczkowanie skryptem `narzedzia/przygotuj-wydanie.ps1`: zaliczone w osobnym
  katalogu testowym, bez nadpisywania istniejącego wydania i bez zmiany wersji.
- Sprawdzono wizualnie `testy/odczyt-uczestnikow.png`: status i selektory są
  czytelne w wąskim panelu.

**Nie jest zielony cały zestaw integracyjny:** `pusty-uczestnik.cjs` zatrzymuje
się przy oczekiwaniu pustego e-maila (linia 65). Obecny `uczestnicy.js` oraz
`pusty-uczestnik.test.cjs` wymagają `test@test.pl`; wcześniejsza dokumentacja
`TABELA_UCZESTNIKOW.md` już odnotowywała niezaliczony test pustego uczestnika.
Nie zmieniono tej niezwiązanej logiki ani oczekiwań tego testu. Dalsze asercje
tego scenariusza nie zostały wykonane. Nie deklarujemy przejścia wszystkich testów.

## Test produkcyjny — niewykonany

1. Przeładować rozszerzenie, otworzyć termin → Uczestnicy z opisanymi 8 osobami.
   Bez wyboru tabeli sprawdzić status ODCZYTANO, liczbę 8 oraz kolumny 4 i 5.
2. Porównać każdą osobę i kolejność z CRM, bez zatwierdzania formularzy.
3. Wybrać tabelę ręcznie i ponowić odczyt. Przy kilku kandydatach sprawdzić brak
   samodzielnego przełączenia na inną tabelę.
4. Po zwykłej operacji użytkownika w CRM (dodanie, usunięcie, edycja) sprawdzić
   aktualizację odczytu; zmienić termin bez przeładowania i sprawdzić nową listę.
5. Jeśli nagłówki nie są rozpoznane, wygenerować istniejący raport diagnostyczny:
   sprawdzić `tabele[].odczyt`, kolumny i kategorię błędu, bez kopiowania danych osób.

Odczyt obejmuje bieżący dokument. Nie dodano obsługi iframe, Shadow DOM CRM,
wirtualizacji ani automatycznego przechodzenia między stronami listy. Zmiana
właściwości `input.value` bez zdarzenia i bez mutacji DOM wymaga przycisku ponowienia.
Układy podsumowań inne niż `tfoot`, rozpoznane etykiety sum i oznaczona nawigacja
mogą wymagać dopasowania na podstawie rzeczywistej struktury CRM.
