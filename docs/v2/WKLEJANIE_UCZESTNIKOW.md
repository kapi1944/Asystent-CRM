# Inteligentne wklejanie uczestników — 23.10.2026

## A. Diagnoza

Pole `faktyczna` korzystało ze zwykłego wklejania przeglądarki. HTML tabeli nie
był odczytywany, a `parsujListe` dzielił tekst po końcach linii. Osobne numery
LP stawały się błędnymi rekordami. Parser rozpoznawał tylko nagłówki dwóch
pierwszych kolumn „Imię / Nazwisko”, bez LP i zbiorczego „Nazwisko i imię”.
Łączył pozostałe komórki w nazwę osoby i usuwał puste komórki, tracąc informację
o ich położeniu. Samo usuwanie pustych wierszy nie rozwiązywało tych problemów.
Podział Nazwisko → Imię przyjmował ponadto, że nazwisko to pierwszy wyraz.

Przepływ pozostał wspólny: pole panelu → struktura schowka → `parsujListe` →
`rozwiazListe` → `ocenImport` → dotychczasowy podgląd, korekty i porównanie →
`importujUczestnikow` → `przygotujWierszImportu` → pola CRM. Panel boczny
przekazuje zdarzenie do tej samej instancji operacji w karcie CRM.

## B. Zakres zmian

- `uczestnicy.js`: odtworzenie struktury, normalizacja, mapowanie nagłówków,
  etykiety pól, dane źródłowe, walidacja i wyniki analizy.
- `panel.js`, `panel.css`: lokalny paste, kompaktowe szczegóły z oryginałem,
  cofnięcie czyszczenia, kolejność rekordów, decyzje o powtórzeniach i danych dodatkowych.
- `sidepanel.js`, `kontroler-panelu.js`: przekazanie tekstu, HTML i zaznaczenia
  istniejącym kanałem rozszerzenia; odtworzenie kursora i kontrola odbiorcy.
- `dom.js`: wykorzystanie jednoznacznie opisanych kolumn roli i telefonów
  w istniejących polach importera.
- Nowe testy: `testy/wklejanie.test.cjs`, `testy/wklejanie.cjs`.
- `narzedzia/przygotuj-wydanie.ps1`, `testy/style.cjs`: uwzględnienie lokalnych
  zależności słowników dodanych równolegle do manifestu, w paczce i testach DOM.
- Korekty testów regresyjnych: `pusty-uczestnik.cjs` sprawdza istniejący już
  e-mail zastępczy i szczegóły kompaktowego komunikatu; `tabela-uczestnikow.cjs`
  mierzy geometrię w skali 100%; `panel.cjs` oczekuje gotowości i stabilnego
  uchwytu po animacji. Asercje zachowano. Mechanizmu pustych uczestników,
  przeciągania, uprawnień ani manifestu w tym zadaniu nie zmieniano.

Katalog źródłowy nie zawierał metadanych Git. Nie wykonywano resetu ani push.

## C. Formaty

Tekst, tabele HTML, TSV, CSV z przecinkiem i średnikiem, pola cytowane,
kolumny oddzielone pionową kreską lub wieloma spacjami, listy numerowane
i punktowane, CRLF i nietypowe odstępy Unicode. Rozpoznawanie dotyczy formatu
schowka, bez odrębnych parserów Gmaila, Outlooka, Excela czy edytorów dokumentów.

## D. Normalizacja

Nagłówki wskazują pola i kolejność. Numery LP w komórce, przy nazwie lub
w osobnej linii przed rekordem są usuwane z interpretacji. Osierocony numer
pozostaje błędem do korekty. Puste wiersze nie tworzą osób. Granice komórek,
źródłowe numery wierszy i kolejność pozostają zachowane.

Pole otrzymuje oczyszczony tekst tylko przy jednoznacznym wyniku. Szczegóły
pokazują format, liczbę pozycji źródłowych, LP, nagłówki, puste wiersze i oryginał.
Natychmiastowe cofnięcie przywraca tekst oraz kursor. Po późniejszej edycji
oryginał nadal można obejrzeć, a cofnięcie jest zablokowane, aby nie nadpisać
ręcznych zmian. Wklejenie wewnątrz wyrazu pozostaje zwykłym wklejeniem.

## E. Rozpoznawanie danych

Ręczny wybór ma pierwszeństwo. AUTO korzysta z nagłówków i etykiet, kolumn,
potwierdzonych danych CRM oraz reguł parsera. W końcowym stanie katalogu
zachowano także słowniki PESEL wprowadzone równolegle w innym zadaniu.
Niejednoznacznego rekordu nie potwierdza sama większość listy. Rozbudowano
podział wieloczłonowych nazw; gdy nie można ustalić granicy imion i nazwiska,
propozycja wymaga potwierdzenia lub edycji. Polskie znaki, apostrofy i człony
nazw pozostają zachowane. Wcześniej zapisany tryb użytkownika jest respektowany.

## F. Ochrona danych

HTML jest odczytywany w odłączonym dokumencie, bez przenoszenia jego elementów
do interfejsu. Nowe elementy prezentują tekst przez `textContent` i `value`.
Skrypty i aktywne elementy nie są wykonywane. Test z obrazem śledzącym
potwierdził brak żądań sieciowych. Nie dodano uprawnień do schowka ani API.

Niejednoznaczne/scalone tabele, tekst poza tabelą oraz różnice zawartości między
HTML a zwykłym tekstem powodują fallback z ostrzeżeniem. Wadliwe rekordy
zachowują źródło i kontrolki naprawy w istniejącej tabeli. Wyniki analizy:
POPRAWNY, WYMAGA SPRAWDZENIA, NIEKOMPLETNY i BŁĄD PARSOWANIA uzupełniają
dotychczasowe statusy operacyjne.

Nieobsługiwane dodatkowe dane, np. firma, pozostają do sprawdzenia i wymagają
decyzji o ich pominięciu. Nie są dopisywane automatycznie do nazwiska. Znane
pola roli i telefonów wykorzystują dotychczasowe mapowanie CRM. Powtórzenia
pozostają w podglądzie; użytkownik może wskazać, że to różne osoby. Brak dostępu
do tabeli CRM jest komunikowany bez deklarowania braku duplikatów.

Wklejenie nie uruchamia dodawania ani zapisu formularza. Import wybiera tylko
gotowe, zatwierdzone rekordy i zachowuje istniejące zabezpieczenia CRM,
wznowienie i anulowanie. Limit 500 obejmuje także błędne rekordy źródłowe.
Pełna analiza nie jest wykonywana przy każdym naciśnięciu klawisza.

## G. Weryfikacja i równoległe zmiany

Testy jednostkowe końcowego stanu katalogu: **148/148 PASS**, w tym
26 nowych testów wklejania. Obejmują listy 1/8/20/50/100/500 osób, liczniki,
formaty, polskie znaki, wieloczłonowe nazwy, tryby, niejednoznaczności,
cytowanie, dodatkowe kolumny, powtórzenia i granice zaznaczenia.

Składnia: **58/58 plików JS/CJS PASS** (produkcyjne JS i testy w katalogu `testy`).

Weryfikacja przeglądarkowa: **9/9 wybranych skryptów PASS**. Obejmuje
syntetyczny CRM, Chrome MV3 i rzeczywisty
natywny panel boczny: import, import hurtowy, puste osoby i partie, opcje
pustych osób, tabelę uczestników, rozpoznanie formularza, przełączanie paneli,
wklejanie i geometrię panelu. Testy nie łączą się z serwerem CRM. Osobno
sprawdzono HTML bez text/plain, uszkodzony i aktywny HTML, sprzeczne
reprezentacje, cofnięcie, edycję, kursor i szerokości 320/400/650 px.

Projekt nie ma etapu kompilacji/transpilacji. Oryginalny skrypt
`narzedzia/przygotuj-wydanie.ps1` poprawnie spakował **44 pliki**, weryfikując
sumy kopii. Dodatkowo sprawdzono kompletność skryptów i arkuszy wskazanych
w manifeście oraz zgodność źródeł z gotową paczką. Paczka testowa znajduje się
poza źródłowym katalogiem projektu:

`C:/Users/madej/.codex/visualizations/2026/10/23/01a167d5-4e32-7a90-8751-086434f16268/weryfikacja-zaleznosci/wydania/Asystent-CRM-1.1.0.zip`

SHA256: `6f0a99af65eec7695ea94b19f6c7411e107d28cc53f8077718be48500b842600`.

Podczas weryfikacji inna operacja
zmieniła `manifest.json` i reguły w `uczestnicy.js`, dodając zależności PESEL.
Przejściowo Chrome odrzucił załadowanie rozszerzenia z powodu brakującego
`slowniki-pesel-dane.js`. Po pojawieniu się pliku uwzględniono zależności
w pakowaniu i wspólnej atrapie DOM, następnie powtórzono weryfikację na
bieżącym katalogu. Nie cofano równoległych zmian parsera ani manifestu.
Wcześniejszą kopię bez słowników sprawdzono osobno: 141 testów jednostkowych
i 9 skryptów przeglądarkowych przeszło. Końcowe wyniki powyżej dotyczą już
stanu ze słownikami.

Użytkownik potwierdził, że prace PESEL w drugim czacie nadal trwają. Wyniki
odnoszą się do sprawdzonego stanu i zapisanej paczki o sumie podanej powyżej.
Po kolejnych zmianach w tamtym zadaniu należy ponownie uruchomić testy
jednostkowe, przeglądarkowe i pakowanie.

Pierwsze uruchomienia ujawniły też nieaktualne oczekiwania testu pustych osób
i zależność testu przeciągania od animacji rozwijania. Poprawiono warunki
testowe, zachowując asercje i kod tych funkcji. Test anulowania krótkiego
importu raz przekroczył czas przy równoległym uruchomieniu przeglądarek;
końcową serię wykonano kolejno, bez tego błędu.

## H. Weryfikacja produkcyjna

Nie wykonano testu na rzeczywistym serwerze CRM ani kopiowania z prawdziwych
wiadomości Gmail/Outlook/Thunderbird i dokumentów biurowych. Użyto
reprezentatywnych danych oraz zdarzeń `ClipboardEvent`/`DataTransfer`.
Nie odczytywano i nie zmieniano systemowego schowka użytkownika.

Należy przeładować rozszerzenie, wkleić
rzeczywistą tabelę, sprawdzić liczby, imiona, nazwiska i oryginał w obu panelach,
a następnie porównać z widoczną listą CRM i ręcznie zatwierdzić dodawanie.
Sam zapis formularza pozostaje osobną czynnością użytkownika.
