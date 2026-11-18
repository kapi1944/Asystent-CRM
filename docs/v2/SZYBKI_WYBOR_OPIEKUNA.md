# Szybki wybór opiekuna

W istniejącym rozszerzeniu MV3 dodano cztery przyciski w siatce 2 × 2, pod filtrem opiekuna i przed „Czyść” oraz „Szukaj”. Oryginalna lista pozostaje dostępna. Kolory: Dawid `#F6B26B`, Iza `#FFE599`, Kamila `#9FC5E8`, Kasia RB `#FCE4D6`; tekst `#222222`. Aktywny skrót ma ciemną ramkę, podkreślenie i `aria-pressed`.

## Mapowanie

Pełne nazwy zostały potwierdzone przez użytkownika w zadaniu. W plikach projektu nie ma potwierdzonych identyfikatorów tych opcji.

| Przycisk | Domyślna pełna nazwa CRM |
| --- | --- |
| Dawid | Dawid Chyła |
| Iza | Izabela Czugała |
| Kamila | Kamila Zaremba |
| Kasia RB | Katarzyna Rohde-Buraczek |

W Opcjach rozszerzenia, w sekcji „Szybki wybór opiekuna”, można zamiast nazwy wpisać rzeczywistą wartość `value` opcji CRM. Wyszukiwanie preferuje dokładną wartość, następnie pełną nazwę z ujednoliconymi spacjami i wielkością liter. Nie dopasowuje fragmentów imion ani indeksów listy. Identyfikatory `test-*` występują wyłącznie w lokalnym teście i nie stanowią konfiguracji produkcyjnej.

Brak, puste przypisanie, opcja wyłączona, niejednoznaczna nazwa lub wartość oraz przypisanie tej samej osoby do dwóch skrótów powodują wyłączenie odpowiedniego przycisku. Przy powtarzających się pełnych nazwach należy wpisać stabilną wartość opcji. Tytuł przycisku wskazuje problem z mapowaniem. Po doładowaniu opcji przycisk może stać się dostępny.

Funkcja jest domyślnie włączona. Wyłączenie i ponowne włączenie działa przez `chrome.storage.local` oraz `storage.onChanged`, bez odświeżania CRM. Oryginalny filtr nie jest ukrywany.

## Integracja i wyszukiwanie

- `opiekunowie-crm.js` działa w MAIN, z dostępem do istniejącego jQuery/Chosen. Rozpoznaje wyłącznie wyszukiwarkę na `/cmr/wavepanel/szko.php`, bez parametru `show`, na podstawie formularza, jego akcji, kompletu etykiet pól oraz jednoznacznych przycisków „Czyść” i „Szukaj”. Niejednoznaczny formularz pozostawia bez zmian.
- Ustawia wartość oryginalnego `select`, aktualizuje Chosen przez `chosen:updated`, a następnie emituje natywne `input` i `change`. Pozostałe pola pozostają bez zmian. Stan aktywności śledzi natywne i jQuery `change`, reset oraz odtworzenie formularza.
- Po aktualizacji kontrolki klika oryginalny „Szukaj”. Nie pobiera danych samodzielnie. Zachowuje działanie istniejącego submitu i jego walidację.
- Kliknięcia w ciągu 150 ms są łączone w ostatni wybór. Rewizja wyboru anuluje poprzednią oczekującą operację. Moduł czeka na zakończenie żądań jQuery oraz 100 ms spokoju przed ustawieniem filtra i przed wyszukaniem. Maksymalny czas pojedynczego oczekiwania to 10 sekund; po przekroczeniu nie uruchamia wyszukiwania.
- Nie dubluje wyszukiwania już uruchomionego zmianą kontrolki, jeśli rozpoznano kliknięcie „Szukaj”, submit albo globalne zdarzenie jQuery AJAX wysyłające pełne dane formularza do jego oryginalnego adresu. Pomocnicze żądanie zawierające tylko dane opiekuna nie jest traktowane jako wyszukiwanie.
- Jeden obserwator DOM śledzi formularz i wymianę jego przodków. Szersza obserwacja działa tylko podczas oczekiwania na formularz. Moduł usuwa sklonowane przyciski i przenosi ostatni oczekujący wybór do odtworzonego formularza. Ręczny wybór, „Czyść”, ręczne wyszukiwanie, wyłączenie funkcji i opuszczenie widoku anulują oczekujące operacje.

## Pliki

Dodano: `opiekunowie-crm.js`, `opiekunowie-ustawienia.js`, `opiekunowie.css`, `testy/opiekunowie.cjs`, ten dokument oraz podgląd `testy/opiekunowie-320.png`.

Zmieniono: `manifest.json`, `ustawienia.html`, `ustawienia.js`, `narzedzia/przygotuj-wydanie.ps1`. Nie zmieniano backendu ani istniejącej logiki pobierania szkoleń. Lista plików przyszłego wydania zawiera nowy moduł; istniejących paczek nie nadpisywano.

Test regresji odświeżył również podgląd ustawień `testy/kalendarz-ustawienia.png`.

## Faktycznie wykonane sprawdzenia lokalne

`node testy/opiekunowie.cjs` uruchamia rzeczywiste rozszerzenie MV3 w Chrome, z rozdzielonymi MAIN/ISOLATED i prawdziwym storage. Dokument CRM, wartości opcji i odpowiedzi AJAX są syntetyczne, wszystkie żądania przechwycone, rozwiązywanie nazw wyłączone. Lokalny jQuery jest rzeczywisty; Chosen zastępuje atrapa zdarzeń.

Sprawdzenia obejmują dziesięć scenariuszy z zadania: cztery mapowania i automatyczne wyszukiwanie, zachowanie pozostałych filtrów, ręczny wybór, „Czyść”, wielokrotne odtwarzanie bez duplikacji, szybkie przełączanie także podczas AJAX i wymiany formularza, brak lub duplikację opcji. Dodatkowo sprawdzane są zdarzenia Chosen, klawiatura, brak podwójnego wyszukiwania po `change`, późne doładowanie opcji, anulowanie oczekującego wyboru, oryginalny submit z nawigacją, ustawienia na żywo, wykluczone podstrony oraz brak wyjątków JS.

Geometrię, kolory i zrzut formularza przy szerokości ekranu 320 px sprawdzono lokalnie: dwie równe kolumny, oryginalna szerokość formularza, przyciski przed akcjami, brak poziomego przewijania.

Wynik: wszystkie powyższe scenariusze przeszły. Test regresji `node testy/kalendarz-mv3.cjs` także przeszedł: ustawienia i podgląd, trwałość, klasyczny/ulepszony kalendarz, oba tryby panelu i zachowanie dat. Kontrola składni zmienionych skryptów zakończyła się bez błędów.

## Do sprawdzenia w rzeczywistym CRM

Nie wykonano połączenia z produkcyjnym CRM. Należy potwierdzić etykiety i strukturę formularza, jego adres akcji, faktyczne opcje, wygląd z produkcyjnym Chosen oraz sposób zakończenia wyszukiwania. Rozpoznanie jest celowo zachowawcze: nierozpoznany formularz nie dostaje przycisków.

Kolejność lokalnie potwierdzono dla jQuery AJAX i natywnego submitu. Jeśli CRM używa `fetch`, surowego XHR, `global: false`, osobnego adresu AJAX, JSON albo dłuższej asynchronicznej aktualizacji bez sygnału zajętości, trzeba oprzeć oczekiwanie i wykrywanie automatycznego wyszukiwania na rzeczywistym mechanizmie CRM. Nie deklarujemy pełnej poprawności tych niezweryfikowanych wariantów.
