# Diagnostyka rzeczywistego CRM

## Włączenie i zebranie raportu

1. W `chrome://extensions` przeładuj istniejące rozszerzenie (lub wybierz **Załaduj rozpakowane** i ten katalog). Odśwież CRM. Wyłącz poprzedniego Pomagiera na czas weryfikacji.
2. W panelu rozwiń **Historia i ustawienia**, wybierz widoczność **Zaawansowany** i zaznacz **Tryb diagnostyczny**. Ustawienie jest zapisywane w `chrome.storage.local`. Sekcja **Diagnostyka CRM** pojawia się tylko po włączeniu tej opcji. Logowanie diagnostyczne to osobny, opcjonalny przełącznik. Do zwykłego zgłoszenia problemu wystarczy **Konfiguracja / Zgłoś problem** z bezpiecznym raportem F3.
3. Otwórz kolejny widok z checklisty. Poczekaj, aż CRM zakończy ładowanie tabel i formularzy; otwórz potrzebną zakładkę lub okno formularza.
4. Kliknij **Analizuj bieżący widok**. Sekcja pokaże rozpoznany widok, zamaskowany pathname, liczbę tabel, formularzy i kontrolek oraz stan MutationObserver. Nagłówki i szczegóły są w polu raportu JSON.
5. Kliknij **Kopiuj raport diagnostyczny**. Gdy schowek jest zablokowany, raport zostanie zaznaczony; naciśnij Ctrl+C. Możesz wkleić JSON do lokalnego pliku. Nie potrzeba dodatkowego uprawnienia schowka ani pobierania.
6. Po zmianie zakładki, filtrów, paginacji lub otwarciu formularza analizuj ponownie. Raport jest migawką, a nie automatycznie aktualizowaną kopią strony. Zmiana URL lub wyłączenie trybu usuwa migawkę.

Raport nie jest zapisywany w pamięci rozszerzenia i nie jest wysyłany przez rozszerzenie. Kopiowanie do schowka następuje wyłącznie na żądanie. Ręczne mapowanie tabel i kolumn pozostaje dostępne.

## Checklista widoków — zalecana kolejność

- [ ] Strona główna CRM (z widocznym menu).
- [ ] Lista szkoleń (nagłówki tabeli, filtry i paginacja).
- [ ] Widok konkretnego szkolenia.
- [ ] Lista uczestników tego szkolenia.
- [ ] Formularz uczestnika oraz osobno zakładka/formularz importu.
- [ ] Dodawanie klienta.
- [ ] Weryfikacja NIP odbiorcy.
- [ ] Wyszukiwanie szkolenia.
- [ ] Dodawanie szkolenia.
- [ ] Dodaj szkolenie – Z, jeśli jest osobnym widokiem.

Nie zapisuj formularzy ani nie usuwaj uczestników w celu wykonania diagnostyki. Raportowanie nie zmienia wartości pól.

## Co raport zbiera

Tabele: indeks, atrybuty strukturalne, liczbę wierszy i kolumn (z uwzględnieniem colspan), wszystkie wiersze nagłówków, colspan/rowspan, jeden przykładowy wiersz z numerami kolumn i liczbą komórek, zagnieżdżenia oraz kontrolki. Uwzględnia też puste i ukryte tabele bieżącego dokumentu. Role są hipotezami opartymi wyłącznie na nagłówkach; brak podstaw daje `nierozpoznana`.

Formularze i kontrolki: tagName, id, class, name, type, role, aria-label, placeholder, etykiety i relacje label–pole (`for` albo zagnieżdżenie), teksty bezpiecznych opcji select bez ich wartości. Kontrolki poza form też są raportowane.

Nawigacja: widoczne odnośniki i przyciski w kontenerach nawigacji, bezpieczne podpisy, zamaskowane ścieżki odnośników tej samej domeny. Pięć wymaganych celów ma listy kandydatów według dokładnego podpisu. To nie zmienia istniejącej logiki nawigacji.

MutationObserver: stan aktywności, liczba istotnych partii mutacji, ograniczenie odświeżania do jednego zaplanowanego wywołania co 300 ms. Mutacje nie generują logu każdej zmiany. Logowanie można wyłączyć niezależnie; poziomy DEBUG, INFO, WARN i ERROR nie zawierają treści raportu, wartości pól ani szczegółów błędów pochodzących z CRM.

## Redagowanie i ograniczenia

- Zwykłe komórki i nieznane teksty mają `<REDACTED>`; nie eksportujemy danych uczestników, firm, adresów, e-maili, telefonów, NIP ani uwag.
- Tekst pozostaje tylko po dokładnym dopasowaniu do lokalnego słownika etykiet i podpisów interfejsu. Dotyczy to również nagłówków, etykiet, aria-label, placeholder i selectów. Nieznana etykieta też jest redagowana — to celowa ostrożność.
- Id, klasy i name ze ścisłego słownika technicznego pozostają czytelne (np. `nip`, `nazwisko`, `form-control`). Pozostałe otrzymują oznaczenia `<ATRYBUT_1>` itd. Takie same wartości mają takie same oznaczenia w obrębie raportu. Nie ma eksportu mapy oryginałów. Ten słownik nie jest mapą selektorów CRM.
- Nieznane segmenty pathname są zastępowane `<ID>`, query i hash pomijane. Nie raportujemy zewnętrznych adresów, mailto, javascript ani wartości parametrów.
- Nie eksportujemy value, checked, selected, wartości opcji, ukrytych tokenów, dowolnych data-* ani innerHTML. Liczby w raporcie to indeksy, rozmiary i liczniki struktury.
- Drzewo przykładowych komórek ma maksymalnie 3 poziomy potomków i 20 dzieci na element. Listy kontrolek/nawigacji mają limit 300; opcje select limit 100. Pełne liczby wierszy i kolumn są niezależne od tych limitów.
- Odczyt obejmuje bieżący dokument, bez zawartości iframe i Shadow DOM CRM. Nie pobiera kolejnych stron ani danych z serwera.
- Nieznane techniczne identyfikatory są redagowane, więc sam raport może nie wystarczyć do ustalenia dokładnego selektora. Najpierw ocenimy strukturę i potrzebę rozszerzenia słownika o potwierdzone, bezpieczne nazwy. Nie zgadujemy ich teraz.

Inspektor kliknięć pominięto: bez wiedzy o zdarzeniach CRM nie można zagwarantować przechwycenia akcji uruchamianych np. na pointerdown albo przez wcześniejsze nasłuchy strony. Generator struktury nie ingeruje w te zdarzenia.

## Kontrola prywatności przed przekazaniem

Przejrzyj skopiowany JSON w lokalnym edytorze. Wyszukaj znane nazwisko, nazwę klienta, e-mail, telefon, NIP i adres z otwartego rekordu. Nie powinny występować. Sprawdź zwłaszcza nagłówki, etykiety, opcje select, atrybuty i ścieżki. Nie doklejaj pełnego adresu z paska, HTML strony ani zrzutu ekranu z danymi klientów. Jeśli znajdziesz dane biznesowe, nie przekazuj raportu; opisz problem bez tych danych.

## Co przekazać w następnym kroku

Dla każdego widoku przekaż osobny sprawdzony JSON oraz jego nazwę z checklisty. Dopisz: czy widok jest pełną stroną, zakładką czy modalem; czy tabela ma paginację; czy oczekiwane formularze/tabele znalazły się w raporcie; jakie etykiety interfejsu zostały redagowane (wyłącznie po upewnieniu się, że nie są danymi biznesowymi). Nie przekazuj numeru rekordu, danych klienta ani uczestników.

Bez rzeczywistego CRM nadal nie potwierdzamy selektorów, znaczenia pól, widoków, opcji, zachowania dynamicznego DOM ani ręcznego ładowania MV3 w używanym Chrome.

## Testy lokalne

`node --test --test-isolation=none testy/logika.test.cjs` — dotychczasowe 19 testów.

Z dostępnym lokalnie Playwright (ścieżka przez `ASYSTENT_PLAYWRIGHT`) i Chrome (`ASYSTENT_CHROME`): `node testy/diagnostyka.cjs`, `node testy/przegladarka.cjs`, `node testy/mv3.cjs`. Wszystkie żądania strony testowej są przechwytywane, rozwiązywanie domen wyłączone; testy nie odwiedzają rzeczywistego CRM.

## Pasek druków pod tabelą (2026-10-07)

Raport paskiPodTabelami zawiera indeks tabeli, relację nextElementSibling,
kontener, teksty interfejsu, typy, zredagowane href, obecność onclick i powiązanie
formularza. Surowe akcje obejrzyj lokalnie w podpowiedziach opcji przypisania
(nie są eksportowane, aby nie ujawniać identyfikatorów). Potwierdź wspólny
kontener i wszystkie jego kontrolki, listę, ankietę, kartę informacyjną, warianty
logo, wynik GÓRA/DÓŁ oraz zachowanie oryginalnych handlerów przy click().
Brak potwierdzenia pozostawia oryginalny pasek. Nie zapisuj formularza podczas
diagnostyki. Firma uczestnika i identyfikator szkolenia nadal wymagają potwierdzenia.
