# Kompaktowa tabela uczestników — 2026-10-19

## Przyczyna

`panel.css` wymuszał `min-width: 620px`, `table-layout: fixed`, sztywne
szerokości LP/⇄/Status/Akcje oraz podział pozostałego miejsca między trzy pola.
Status dziedziczył `overflow-wrap: anywhere` z komórek i treści panelu.
Wspólny system wizualny dodawał komórkom padding 10×8 px. Długie etykiety
statusów łamały się wewnątrz słów, zwiększając wysokość całych wierszy.

Dodatkowo `table.insertRow()` przy istniejącym tylko nagłówku umieszczał
uczestników w `thead`. Renderer tworzy teraz osobny `tbody` i dodaje rekordy
bezpośrednio do tej grupy.

Sprawdzono też `sidepanel.css`, `system-wizualny.css`, `kontroler-panelu.js`
i `sidepanel.js`. Oba tryby korzystają z tego samego widoku i stylów;
istniejąca serializacja przekazuje użyte klasy, role, opisy ARIA i tytuły.
Te pliki nie wymagały zmian. Pola mają `min-width: 0`; ich wartości nie są
skracane w modelu.

## Zmiany

- `panel.js`: krótkie statusy, pełne opisy, poprawny `tbody`, jawne role
  tabeli/grup/wierszy/komórek, pełne wartości pól w tytułach, przycisk `@`
  odsłaniający pusty e-mail w karcie. Przycisk ma opis „Dodaj e-mail — rekord N”.
- `panel.css`: lokalne szerokości, kompaktowe odstępy, status bez zawijania,
  Container Query, kolor duplikatu czerwony, statusy do sprawdzenia pomarańczowe.
- `testy/tabela-uczestnikow.cjs`: nowy test geometrii, prezentacji i interakcji.
- `testy/tryby-mv3.cjs`: sześć szerokości prawdziwego natywnego panelu,
  zachowanie edycji przy zmianie rozmiaru i odsłanianie pustego e-maila.
- `testy/panel.cjs`: oczekiwania dla kart zamiast dawnego przewijania poziomego.
- `testy/import.cjs`, `testy/rozpoznanie-importu.cjs`: nowe etykiety.
- `testy/hurtowy-import.cjs`: liczenie wierszy wyłącznie w `#tab_zak`,
  ponieważ selektory Playwright przechodzą także do Shadow DOM podglądu.

Pozostałe dodatki to ten raport, logi i obrazy `testy/tabela-*`.
Parser, reguły importu i wyznaczania statusów pozostają bez zmian.
Nie wykonano commit ani push. W bieżącym katalogu brak metadanych `.git`,
więc nie można było przygotować porównania przez Git.

## Układ i przełączanie

Kontener `.przewijanie-tabeli` ma nazwę `uczestnicy` i `container-type: inline-size`.
Do **639 px rzeczywistej szerokości kontenera** pokazuje karty; powyżej tej
wartości pozostaje siedmiokolumnowa tabela. To nie jest próg szerokości okna
ani zewnętrznego panelu: sekcja, obramowania i pionowy pasek przewijania
również zajmują miejsce. W testach panel 650 px nadal korzysta z kart,
a panel 800 px pokazuje pełną tabelę. Wszystkie sześć szerokości sprawdzono
w obu trybach.

Zmiana szerokości jest wyłącznie zmianą CSS. Nie wywołuje renderowania,
nie zamienia węzłów DOM i nie gubi fokusu ani niezapisanej wartości.

W karcie pierwszy wiersz zawiera LP, zamianę oraz edytowalne imię i nazwisko.
Kolejny pokazuje istniejący e-mail; pusty adres nie zajmuje osobnego wiersza.
Można go odsłonić przyciskiem `@` lub klawiszem Tab. Na dole pozostają status
i akcje. Ostrzeżenia z kandydatami i kontrolki naprawy błędu mogą zajmować
dodatkowe miejsce, ponieważ informacje potrzebne do importu muszą być widoczne.

W szerokiej tabeli zwykłe rekordy mają 36–44 px wysokości, także przy dwucyfrowym
LP. Status ma własną klasę `.asystent-status-badge`, `white-space: nowrap`,
`overflow-wrap: normal`, `word-break: normal` i `width: max-content`.
Wąskie LP i przycisk zamiany nie zabierają miejsca polom nazw.

Długie dane są wizualnie skracane w polach wejściowych. Pełna wartość jest
w polu i jego tytule; kliknięcie pozwala ją odczytać i edytować.
Enter i blur nadal zatwierdzają przez istniejące procedury.

## Statusy

| Stan | Etykieta | Pełny opis |
| --- | --- | --- |
| gotowy | ✓ Gotowy | Gotowy do dodania. |
| istnieje | = Już w CRM | Uczestnik już istnieje w CRM. |
| kolejnosc | ! Kolejność | Sprawdź kolejność imienia i nazwiska. |
| mozliwy | ≈ Podobny | Możliwe dopasowanie do istniejącej osoby. |
| duplikat | × Duplikat | Wykryto duplikat. |
| pomin | Pominięty | Uczestnik pominięty. |
| bledny | ! Sprawdź | Sprawdź poprawność danych. |

Pełne opisy są w `title` oraz dostępnej nazwie ARIA znacznika. Przy błędzie
parsera przyczyna pozostaje także widocznym tekstem obok kontrolek poprawy.
Kolory pochodzą z tokenów V1; kolorowanie rzeczywistych wierszy CRM nie zmienia się.

## Wyniki testów

- Jednostkowe: **115/115 PASS** (`node --test --test-isolation=none testy/*.test.cjs`).
- Składnia: **47/47 plików JS/CJS** sprawdzonych przez `node --check`.
- Przeglądarkowe: uruchomiono wszystkie **17 istniejących skryptów** oraz nowy
  test tabeli. Końcowo **17/18 PASS**, z jednym niezaliczonym testem opisanym poniżej.
- PASS: diagnostyka, import, import hurtowy, kalendarz, kalendarz MV3, logo,
  MV3, panel, program, przeglądarka, rozpoznanie importu, system wizualny,
  szablony, tabela uczestników, tryby MV3, udostępnianie i wybór klienta.
- Test nowej tabeli: 27 osób; 320/360/400/500/650/800 px; wszystkie siedem
  etykiet; brak poziomego overflow; wysokość zwykłych wierszy; edycja Enter/blur;
  zachowanie aktywnego pola i niezapisanej wartości przy resize; zamiana;
  pominięcie; pełne długie nazwisko i e-mail; dodanie pustego e-maila;
  zwijanie/rozwijanie; opis i naprawa błędnego rekordu.
- Test prezentacji siedmiu stanów używa jawnej atrapy wyniku oceny, następnie
  przywraca rzeczywistą funkcję. Reguły biznesowe są badane przez istniejące
  testy jednostkowe i importu.
- Prawdziwy panel Chrome: sześć szerokości, 50 osób, edycja, zmiana kontenera
  podczas edycji, przełączanie trybów podczas importu, jedna operacja,
  dokładnie 50 osób i 49 kliknięć Dodaj, brak submit.

**FAIL: `testy/pusty-uczestnik.cjs:65`.** Test oczekuje pustego e-maila,
natomiast aktualny `uczestnicy.js` w `domyslneUczestnika` wymusza
`test@test.pl` dla wariantu `pusty-uczestnik`. Tej funkcji, wartości domyślnej
ani testu nie zmieniano w tym zadaniu. Test zatrzymuje się na tej asercji;
nie należy traktować jego późniejszych scenariuszy jako wykonanych.

Pierwsze uruchomienie ujawniło również zbyt szeroki selektor w teście importu
hurtowego oraz zwężanie przycisku zamiany poniżej 24 px w karcie. Oba problemy
naprawiono i odpowiednie skrypty ponownie przeszły. Log zachowuje także te
pierwsze nieudane próby, aby wyniki były audytowalne.

Wszystkie strony CRM w testach są lokalnymi dokumentami syntetycznymi.
Nie zmieniano rzeczywistego formularza ani nie wykonywano połączeń z serwerem CRM.
Istniejące obrazy pozostałych testów były zachowywane w pamięci i przywracane
po regresji; nowe obrazy tabeli mają osobny prefiks.

Logi: [regresja](../../testy/tabela-regresje.log),
[jednostkowe](../../testy/tabela-jednostkowe.log).

## Zrzuty i ocena wizualna

Przed zmianą zapisano panel o rzeczywistej szerokości **370 px**. Nazwa pliku
została skorygowana po sprawdzeniu rzeczywistej geometrii: wcześniejsza próba
zmiany zmiennej CSS była nadpisywana przez kontrolę geometrii panelu.
Zrzuty po zmianie używają sprawdzonego wymuszenia szerokości testowej wewnątrz
Shadow DOM, a test natywnego panelu używa emulacji rozmiaru jego targetu CDP.

- [Przed — panel 370 px, lista 27 osób](../../testy/tabela-przed-370.png).
- [Po — karty 320 px, lista 27 osób](../../testy/tabela-po-320.png).
- [Po — karty 360 px, lista 27 osób](../../testy/tabela-po-360.png).
- [Po — tabela 800 px, lista 27 osób](../../testy/tabela-po-800.png).
- [Siedem statusów, 360 px — dane prezentacyjne](../../testy/tabela-statusy-360.png).
- [Siedem statusów, 800 px — dane prezentacyjne](../../testy/tabela-statusy-800.png).
- [Natywny panel 360 px](../../testy/tabela-boczny-360.png).
- [Natywny panel 800 px](../../testy/tabela-boczny-800.png).

Na zrzutach 320/360/800 px sprawdzono wizualnie gotowość, obecność w CRM,
duplikat, długie nazwisko i adres. Statusy są czytelne i jednowierszowe;
przyciski Pomiń, zamiany i dodania e-maila pozostają dostępne.
Karty pokazują dwa wiersze przy braku e-maila, trzy przy istniejącym adresie;
rozbudowane ostrzeżenia wymagają dodatkowego miejsca.

## Ograniczenia

- Nie wykonano ręcznego testu czytnikiem ekranu ani wizyty w rzeczywistym CRM.
  Semantykę tabeli zachowano przez role i dostępne nazwy, ale nie zastępuje to
  manualnego sprawdzenia konkretnej technologii asystującej.
- Jeden istniejący test pustego uczestnika nadal nie przechodzi.
- Długie wartości mogą wymagać kliknięcia pola lub odczytu tytułu; nie są
  usuwane z modelu. Bardziej rozbudowane decyzje importowe zwiększają wysokość
  konkretnego rekordu.
- Poziome przewijanie wewnątrz kontenera pozostaje awaryjne. W sześciu
  sprawdzonych szerokościach nowa tabela go nie wymagała.
