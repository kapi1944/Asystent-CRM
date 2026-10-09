# Asystent CRM — dokumentacja projektu

**Wersja:** 1.0  
**Data:** 2026-10-02  
**Status:** dokumentacja bazowa do projektowania i rozwoju  
**Platforma:** Google Chrome / Manifest V3

> Dokumentacja rozdziela funkcje potwierdzone w Pomagier CRM v2/v3 od nowych wymagań Asystenta CRM.

## 1. Cel projektu

Asystent CRM jest nowym, uporządkowanym rozszerzeniem Chrome przeznaczonym do wspomagania pracy w wewnętrznym CRM SEMPER. Ma zastąpić dotychczasowe rozwiązania typu Pomagier CRM, zachowując poprawnie działające funkcje, ale bez przenoszenia niepotrzebnego chaosu, martwego kodu ani przedwczesnych integracji.

Podstawowa zasada: Asystent pomaga wykonywać powtarzalne operacje w CRM, odczytuje informacje z aktualnie otwartej strony, uzupełnia dane i wizualnie wspiera kontrolę poprawności. Operacje ryzykowne lub nieodwracalne wymagają wyraźnego potwierdzenia użytkownika.

## 2. Zasady projektu

Manifest V3: rozszerzenie ma być zgodne z Chrome Manifest V3. Zachowania znane ze starych skryptów należy zweryfikować pod kątem MV3, zwłaszcza komunikację, pamięć, dynamiczny DOM i automatyczne otwieranie okien wyboru plików.

Najpierw funkcjonalność, potem architektura. Nie tworzyć nadmiarowych warstw i abstrakcji. Kod ma być prosty, czytelny, łatwy do debugowania i podzielony według rzeczywistych funkcji.

Brak automatyzacji bez uzasadnienia. Asystent nie powinien samodzielnie usuwać uczestników, zmieniać danych, wykonywać nieodwracalnych operacji ani zatwierdzać danych bez wyraźnej zgody użytkownika.

## 3. Źródła dokumentacji

Dokumentacja bazuje na analizie Pomagier CRM v2.1, Pomagier CRM v3.0, dostępnego kontekstu wcześniejszych rozmów projektowych oraz wymagań doprecyzowanych podczas projektowania Asystenta CRM.

Funkcje oznaczone jako istniejące pochodzą z wcześniejszych skryptów. Funkcje oznaczone jako nowe lub planowane są wymaganiami projektu i nie należy traktować ich jako już działających.

Nie wszystkie historyczne rozmowy użytkownika są dostępne jako pełne transkrypcje, dlatego dokumentacja nie twierdzi, że wykonano literalny audyt każdej rozmowy z ChatGPT.

## 4. Inwentaryzacja funkcji do migracji

Rdzeń panelu: panel boczny po prawej stronie, zwijanie i rozwijanie, pamięć stanu, rozpoznawanie widoku CRM, odświeżanie po zmianie widoku, obserwacja dynamicznego DOM, alerty, podświetlanie zmienionych elementów i przechowywanie danych tymczasowych.

Nawigacja CRM: strona główna, Dodaj nowego klienta, Zweryfikuj NIP odbiorcy, Dodaj szkolenie – Z, Dodaj nowe szkolenie.

Importer zgłoszenia z e-maila (v2): parser pełnej wiadomości rejestracyjnej i ekstrakcja danych szkolenia, osoby, firmy/faktury oraz dodatkowych zgód i informacji.

Autofill karty zgłoszenia (v2): wyszukiwanie pól po etykietach/opisach i dopasowanie tekstowe, a nie wyłącznie po sztywnych ID. Obsługa pól tekstowych, selectów i checkboxów.

Autofill klienta (v2): firma, ulica, kod, miasto, telefon, e-mail, NIP i osoba kontaktowa.

Weryfikacja NIP (v2): normalizacja, walidacja formatu, wyszukanie pola, wpisanie NIP i uruchomienie wyszukiwania.

Wyszukiwanie szkolenia po tytule (v2): szybkie wyszukiwanie pierwszych 5 słów lub pełnego oczyszczonego tytułu, z ustawieniem typu i daty od.

Automatyczne ustawienia szkolenia Z (v2): typ Zamknięte, data od na jutro, ponawianie próby po gotowości DOM.

Import uczestników (v2/v3): wklejane listy, dane rozdzielane spacjami lub tabulatorami, dane pochodzące np. z Excela/Google Sheets.

Automatyczne tworzenie wierszy (v2/v3): dodawanie pustych wierszy, aż liczba miejsc będzie wystarczająca.

Domyślne dane uczestnika (v2/v3): rola pracownik, telefony 111111111, e-mail test@test.pl. Przy pierwszej migracji zachować 1:1.

Przejście do zakładki importu (v3): zapamiętanie oczekującego importu, przejście do odpowiedniego widoku i wznowienie operacji.

Automatyczne otwieranie importu plikowego (v2): funkcja istniejąca, ale wymagająca osobnej weryfikacji w MV3.

Dopasowanie uczestników (v2): dopasowanie dokładne i przybliżone, normalizacja nazw, niezależność od kolejności imię/nazwisko, tokenizacja, Levenshtein i ekran weryfikacji.

Lista osób z firmy (v3): odczyt uczestników, grupowanie po firmie, wybór firmy, dodanie listy osób i dalszy import.

Osoba zgłaszająca pracowników (v3): odczyt statusu, wykrycie osoby źródłowej, propozycja zmiany, potwierdzenie i zmiana statusu Osoba zgłaszająca pracowników: F.

Historia operacji (v3): data/godzina, firma, NIP, liczba uczestników, osoba zgłaszająca i zmiany statusu.

## 5. NOWA FUNKCJA — porównanie faktycznej listy uczestników

Cel: po szkoleniu klient przesyła listę osób, które faktycznie uczestniczyły. Lista może różnić się od listy CRM, ponieważ osoby zostały zastąpione albo dane zawierają literówki. Asystent ma porównać obie listy i od razu wskazać różnice.

Wejście: użytkownik wkleja listę osób. Może to być zwykły tekst albo dane skopiowane z Excela/Google Sheets. Kolejność osób nie ma znaczenia. Kolejność imię/nazwisko również nie ma znaczenia.

Zielony — zgodny: osoba występuje w CRM i na liście faktycznych uczestników.

Czerwony — do sprawdzenia/usunięcia: osoba występuje w CRM, ale nie została znaleziona na liście faktycznych uczestników. Pierwsza wersja nie usuwa jej automatycznie.

Pomarańczowy — prawdopodobne dopasowanie: osoba nie pasuje dokładnie, ale algorytm wskazuje wysokie prawdopodobieństwo tej samej osoby, np. Łukasz Czempas / Łukasz Czempass. Wymaga potwierdzenia.

Nieznaleziona w CRM — osoba występuje na liście faktycznej, ale nie ma jej w CRM. To może oznaczać nowego uczestnika lub zastąpienie wcześniejszej osoby.

## 6. Zasada bezpieczeństwa przy zamianie

Asystent nie może samodzielnie wywnioskować, że Piotr Kowalski został zastąpiony przez Marka Nowaka tylko dlatego, że Piotr zniknął z listy, a Marek się pojawił.

Prawidłowy wynik to osobno: czerwony Piotr Kowalski — nie znaleziono na liście; oraz nowy Marek Nowak — nie znaleziono w CRM. Użytkownik decyduje, czy jest to zamiana.

## 7. Mechanizm dopasowania

Nowa funkcja powinna wykorzystać i uporządkować istniejącą logikę Pomagiera v2.

Kolejność: 1) dopasowanie dokładne, 2) normalizacja tekstu, 3) dopasowanie niezależne od kolejności imienia i nazwiska, 4) dopasowanie przybliżone, 5) brak dopasowania.

Normalizacja powinna uwzględniać wielkość liter, nadmiarowe białe znaki, kolejność tokenów i polskie znaki w zakresie potwierdzonym przez istniejący mechanizm. Odległość Levenshteina może służyć do wykrywania literówek, ale próg trzeba przetestować na rzeczywistych danych.

## 8. Wizualizacja i podsumowanie

Po porównaniu Asystent powinien podświetlić cały rozpoznawalny wiersz uczestnika w tabeli CRM, a nie tylko nazwisko.

Panel powinien pokazywać podsumowanie: Lista CRM, Lista faktyczna, liczba zgodnych, liczba do weryfikacji, liczba do sprawdzenia oraz liczba osób nieznalezionych w CRM.

Przykład: Lista CRM 30; Lista faktyczna 30; zielone 26; pomarańczowe 2; czerwone 2; nieznalezione 2. Liczby są wyłącznie przykładowe.

## 9. Zakres pierwszej wersji porównania

V1 wykonuje: pobranie uczestników z CRM, przyjęcie wklejonej listy, normalizację, dopasowanie, oznaczenie kolorami, podsumowanie i listę osób nieznalezionych.

V1 NIE wykonuje automatycznie: usuwania uczestników, zmiany danych, tworzenia nowych uczestników ani zamiany jednej osoby na drugą.

Po sprawdzeniu jakości dopasowania można rozważyć V2: Popraw dane, Zamień uczestnika, wybór osoby do zamiany, potwierdzenie i ponowne przeliczenie.

## 10. Testy wymagane przed uznaniem funkcji za gotową

Zmiana kolejności osób.

Zmiana kolejności imię/nazwisko.

Różna wielkość liter i białe znaki.

Literówki w imieniu i nazwisku.

Polskie znaki.

Osoby o podobnych nazwiskach.

Duplikaty.

Osoby brakujące w CRM.

Osoby dodatkowe w CRM.

Ponowne wykonanie porównania i poprawne usunięcie poprzednich podświetleń.

Brak przypadkowego usuwania lub automatycznej zamiany różnych osób.

## 11. Kolejność rozwoju

Etap 0 — dokumentacja i audyt: zatwierdzenie zakresu, selektory CRM, zależności, pamięć, DOM/async i elementy wymagające zmiany z powodu MV3.

Etap 1 — rdzeń: Manifest V3, content script, panel, rozpoznawanie widoku, pamięć, alerty i obserwacja DOM.

Etap 2 — uczestnicy: odczyt tabeli, parser, normalizacja, dopasowanie i kolorowanie.

Etap 3 — porównanie faktycznej listy: interfejs wklejania, porównanie, kolory, osoby nieznalezione i podsumowanie.

Etap 4 — migracja pozostałych funkcji: importer zgłoszeń, autofill, NIP, wyszukiwanie szkolenia, import uczestników, lista osób z firmy, osoba zgłaszająca i historia.

Etap 5 — dopiero po testach: funkcje modyfikujące dane.

## 12. Zasady rozwoju kodu

Preferować proste, czytelne nazwy funkcji i zmiennych, JSDoc/komentarze objaśniające logikę, małe funkcje wykonujące jedno zadanie, minimalne zmiany przy poprawkach i brak nieużywanego kodu przygotowanego na przyszłość.

Nie dodawać API, integracji zewnętrznych, automatyzacji zewnętrznych ani AI bez osobnego uzgodnienia.

## 13. Najbliższy krok

Przed implementacją należy przygotować dokładną macierz audytu funkcji v2/v3: funkcja, wersja, zachowanie, selektory i zależności, pamięć, DOM/async, stabilność oraz decyzja migracja/zmiana/usunięcie.

Dopiero po tej macierzy należy zatwierdzić ostateczną strukturę plików Asystenta CRM. Nie rozpoczynać implementacji na podstawie samej dokumentacji bez audytu i zatwierdzenia architektury.


## Integracja druków i migracja uczestników (2026-10-07)

### A. PANEL ASYSTENTA

Panel zachowuje przeciąganie, pamięć pozycji i animację zwijania do prawej krawędzi.
Zawiera porównanie, wspólną listę wejściową, podgląd importu, konfigurację danych
uczestnika, nawigację oraz zwijaną diagnostykę/przypisanie kontrolek druków.
Nie zawiera siatki druków, wyboru pozycji logo ani przycisku generatora.

**Dodaj uczestników hurtowo** przygotowuje podgląd; niczego nie wpisuje.
Po podglądzie osobny przycisk **Dodaj N uczestników** uruchamia operację.
**Dodaj tylko brakujących** pojawia się po aktualnym porównaniu niepustej listy CRM.
Zmiana listy, decyzji w podglądzie lub tabeli unieważnia porównanie.
Obie operacje korzystają z parsujListe, rozwiazKolejnosc, ocenImport i tej samej
normalizacji kluczNazwy oraz tego samego mechanizmu dopasowań przybliżonych.

Parser obsługuje tekst, TSV/Excel/Sheets, opcjonalny e-mail, NBSP, CRLF/LF,
NFC i wielokrotne spacje. Dwa jawne pola tekstowe pozwalają rozdzielić imiona
oraz nazwiska wieloczłonowe po wybraniu kolejności. AUTO pozostaje zachowawcze;
nieznane lub niejednoznaczne nazwy wymagają decyzji. Niepoprawny e-mail blokuje
rekord. Podgląd pokazuje liczniki, statusy i edycję imienia/nazwiska/e-maila.
Niepoprawny wiersz można poprawić lub wykluczyć. Fuzzy wymaga jawnej decyzji;
dokładne odpowiedniki w CRM i duplikaty wejścia są pomijane.

Potwierdzony adapter formularza **Dodaj wielu** wykorzystuje wcześniejsze
mapowanie form#forma table#tab_zak na klient_os_adm_all.php i pola
params[imie][], params[nazwisko][], params[sta][], params[kie][],
params[tel1][], params[tel2][], params[mail][]. Natywny link to
a.add[title="Dodaj wiersz"]. Import ponownie wykrywa go po każdej operacji:
CRM może ukrywać poprzedni link i umieszczać nowy w ostatnim wierszu.
Inne tabele wymagają ręcznego przypisania i jednoznacznych nagłówków/pól.

Importer wykorzystuje całkowicie puste wiersze, chroniąc także dane kontaktowe
w wierszu bez imienia. Dodaje najwyżej jeden wiersz na rekord (limit listy 500),
czeka do 5 sekund na dokładny przyrost jednego wiersza przez istniejący centralny
MutationObserver. Brak reakcji, zmiana tabeli lub pól zatrzymuje import.
Przycisk Dodaj nie jest wymagany, gdy liczba pustych wierszy wystarcza.
Rekordy są wypełniane sekwencyjnie i sprawdzane po każdym polu.
Wznowienie częściowego rekordu uzupełnia ten sam zarezerwowany wiersz;
zmieniony ręcznie albo wymieniony formularz blokuje automatyczne ponowienie.
Anuluj zatrzymuje kolejne akcje i zachowuje wpisane dane. Operacja nigdy
nie klika Zapisz. Po imporcie użytkownik sprawdza tabelę i zapisuje ją w CRM.

Domyślne dane: pracownik, 111111111 (oba telefony), test@test.pl.
Konfiguracja jest zapisywana w chrome.storage.local/asystentDomyslneUczestnika;
prawdziwy e-mail wejściowy ma pierwszeństwo. Historia asystentHistoria zawiera
czas, rodzaj widoku i liczniki wejścia/dodanych/pominiętych/błędnych, bez nazw osób.
Szkolenie/termin nie są zgadywane z parametrów URL.

Import rozpoczęty poza edytowalnym widokiem można zachować jako oczekujący:
sparsowane rekordy, czas, tryb, kolejność i ścieżka źródłowego widoku w
asystentOczekujacyImport. Po zmianie strony wymagane jest jawne **Kontynuuj**,
sprawdzenie kontekstu i osobne zatwierdzenie podglądu. Brak potwierdzonego ID
szkolenia jest wskazany w komunikacie. Dane są usuwane po udanym imporcie,
anulowaniu oczekiwania albo po 2 godzinach w aktywnej karcie / przy kolejnym
uruchomieniu. Przy zamkniętych kartach fizyczny zapis może pozostać do ponownego
otwarcia rozszerzenia. Częściowo wypełniony rekord można wznowić tylko w tej karcie.

### B. ROZSZERZENIE INTERFEJSU CRM

Adapter dokumenty.js montuje trzy pary **druk / + Logo** w istniejącym kontenerze
bezpośrednio pod tabelą uczestników. Poniżej znajdują się **GÓRA / DÓŁ**,
**Dodaj logo do wszystkich** i **Generator programu szkolenia ↗**.
Rozpoznanie wymaga ręcznego potwierdzenia wszystkich oryginalnych kontrolek
paska oraz relacji nextElementSibling względem jednoznacznej tabeli z nagłówkami
uczestników. Nie zgadujemy selektorów, handlerów ani endpointów.
Surowe teksty/href/onclick/typ/formularz są dostępne lokalnie w podpowiedziach
opcji przypisania; nie są zapisywane. Diagnostyka raportuje relację pod tabelą,
kontener, rodzaje kontrolek i obecność akcji, redagując parametry i treści handlerów.

Kontrolowane proxy wywołuje click() rzeczywistego elementu. Oryginał pozostaje
w swoim rodzicu (zachowuje addEventListener i delegowanie CRM), ukryta jest tylko
jego prezentacja. Nie klonujemy akcji. Nieprzypisana dodatkowa kontrolka lub
brak wymaganych elementów blokuje adaptację i pozostawia oryginały.
Mutacje nie mnożą kontrolek. Wymiana paska przywraca oryginały; identyczne,
jednoznaczne href/onclick mogą odbudować przypisania w tej samej stronie.
Akcje znane tylko przez listenery wymagają ponownego potwierdzenia po wymianie.
Zmiana adresu czyści przypisania.

Ogólne + logo może być przypisane osobno od pozycji GÓRA/DÓŁ. Wybór pozycji
jest pamiętany w asystentPozycjaLogo, ale działa tylko przez osobno potwierdzone
akcje konkretnej pozycji. Przy ogólnym logo pozycja nie jest zmieniana.
Operacja zbiorcza uruchamia kolejno listę, ankietę i kartę; brak akcji lub
synchroniczny błąd nie zatrzymuje pozostałych. Status potwierdza wywołanie,
nie zawartość dokumentu ani zakończenie pobrania. Generator pozostaje jednym
program-generator.html otwieranym w nowej karcie przez istniejący tlo.js.

**DO WERYFIKACJI W CRM — KARTA NA DRZWI + LOGO**: brak potwierdzonego wariantu.
**DO WERYFIKACJI W CRM — GÓRA/DÓŁ**: nie potwierdzono mechanizmu pozycjonowania.
Nie dodano pozornego przetwarzania dokumentów ani fikcyjnych adresów.

### Migracja funkcji Pomagier CRM v2/v3 — uczestnicy

| Funkcja | Status | Zakres |
| --- | --- | --- |
| Wklejanie wielu osób, parser i porównanie | MIGROWANE / ULEPSZONE | Jeden parser i normalizacja, podgląd oraz jawne decyzje |
| Dodawanie i uzupełnianie wierszy | MIGROWANE / ULEPSZONE | Istniejący adapter Dodaj wielu, oczekiwanie DOM, timeout, cancel i wznowienie |
| Historyczne dane domyślne | MIGROWANE / ULEPSZONE | Edytowalne, pamięć lokalna, prawdziwy e-mail ma pierwszeństwo |
| Import pomiędzy widokami | MIGROWANE / ULEPSZONE | Jawna kontynuacja, wygaśnięcie danych i ostrzeżenie o niepotwierdzonym szkoleniu |
| Lista osób z firmy | DO WERYFIKACJI W CRM | Brak potwierdzonej kolumny/relacji firmy; nie dodano drugiego importera |
| Tożsamość szkolenia, paginacja, wymagane eventy CRM | DO WERYFIKACJI W CRM | Nie zgadujemy kontekstu; importer korzysta z wcześniejszego settera input/change |
| Dokładna zgodność z historycznym kodem v2/v3 | DO WERYFIKACJI W CRM | Kod źródłowy historycznego importera nie znajduje się w repozytorium |

Testy lokalne używają syntetycznego DOM i potwierdzonego mapowania formularza;
nie są testem zalogowanego CRM ani produkcyjnych druków. Nie wykonano commit/push.

### Weryfikacja etapu 2026-10-07

- Testy jednostkowe: 42/42 (logika, import, program, kalendarz, pusty uczestnik).
- Testy przeglądarkowe PASS: program.cjs, import.cjs, hurtowy-import.cjs,
  pusty-uczestnik.cjs, panel.cjs, przegladarka.cjs, diagnostyka.cjs (14/14),
  szablony.cjs i wybor-klienta.cjs.
- hurtowy-import.cjs sprawdza potwierdzony formularz, kolejno 0/1/wiele brakujących
  wierszy, rotujący link Dodaj, deduplikację, fuzzy, prawdziwy e-mail, częściowy błąd
  pola i wznowienie w tym samym wierszu, cancel, timeout, ustawienia, historię
  bez nazw oraz oczekujący import po przeładowaniu bez cichego wpisania danych.
- program.cjs sprawdza proxy oryginałów i ich listenery, trzy zwykłe druki, logo,
  pozycje, operację zbiorczą, generator, brak powielenia po mutacji i odtworzenie
  prezentacji oryginałów po utracie kontrolki. Są to neutralne akcje testowe,
  nie potwierdzenie endpointów produkcyjnych.
- kalendarz.cjs: FAIL, asercja początkowej widoczności popupu w linii 41
  (true zamiast false), odtworzona dwukrotnie. Modułu kalendarza nie zmieniano.
- mv3.cjs: timeout oczekiwania na panel przy ładowaniu przez flagi Chrome.
- node --check: 29 plików JS/CJS poprawnych składniowo.
- Brak konfiguracji/poleceń lint, typecheck i build; nie uruchamiano ich
  i nie oznaczono PASS. Playwright pochodzi z lokalnego pakietu; nie instalowano
  zależności i nie korzystano z internetu.

Uruchomienie nowych testów (z lokalnym Playwright dostępnym w NODE_PATH albo
ASYSTENT_PLAYWRIGHT):

```powershell
node --test --test-isolation=none testy/logika.test.cjs testy/import.test.cjs testy/program.test.cjs testy/kalendarz.test.cjs testy/pusty-uczestnik.test.cjs
node testy/import.cjs
node testy/hurtowy-import.cjs
node testy/program.cjs
```

Akceptacja produkcyjna pozostaje do wykonania po przeładowaniu rozszerzenia:
rzeczywiste akcje i układ druków, karta z logo, pozycja logo, pobrania/okna zbiorcze,
wymagane eventy importera, zapis ręczny i lista po zapisie, paginacja, szkolenie
oraz firma. Nie wykonano zapisu w CRM, commitowania ani pushowania.
