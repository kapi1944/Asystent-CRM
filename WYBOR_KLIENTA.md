# NIP w wyborze klienta — adapter oczekujący na potwierdzenie CRM

## Potwierdzona diagnoza

Przegląd repozytorium nie wykazał konfiguracji autocomplete klienta, jego
selektora, requestu ani przykładowej odpowiedzi zawierającej ID i NIP.
Manifest ładuje rozszerzenie na `https://crm-semper.pl/cmr/wavepanel/*`.
Istniejąca diagnostyka redaguje wartości i nie rejestruje odpowiedzi XHR;
nie jest źródłem mapowania danych klientów. Lokalne biblioteki jQuery UI
w testach nie dowodzą użycia tego widgetu w CRM.

Nie obserwowano rzeczywistego CRM ani ruchu sieciowego (zadanie wykonywano
bez internetu). Nie potwierdzono pola, komponentu, zdarzenia wyszukiwania,
adresu requestu, formatu odpowiedzi, ID klienta ani źródła NIP.
Funkcja nie jest automatycznie podłączona do żadnego pola produkcyjnego.

## Przygotowany mechanizm

`wybor-klienta.js` ładuje się w MAIN i udostępnia
`asystentWyborKlienta.podlacz({ pole, biblioteka, odczytajRekord, pobierzNip })`.
Wywołanie wymaga potwierdzonego elementu pola, biblioteki jQuery CRM
oraz istniejącej instancji jQuery UI autocomplete. Jeśli CRM używa innego
komponentu, potrzebny będzie jego potwierdzony adapter prezentacji.

`odczytajRekord(pozycja)` mapuje rzeczywistą pozycję na
`{ identyfikator, nazwa, nip }`, albo zwraca `null`, aby pominąć pozycję.
Nie ma domyślnych nazw pól odpowiedzi CRM. NIP z odpowiedzi ma pierwszeństwo;
`null` lub pusty tekst oznaczają brak NIP. `undefined` oznacza brak wartości
w odpowiedzi i umożliwia opcjonalny `pobierzNip(identyfikator)`.
Ten callback musi korzystać z uprzednio potwierdzonego mechanizmu CRM
i zwracać sam NIP. Moduł nie definiuje endpointów i nie pobiera całej bazy.

Cache `ID -> NIP` oraz mapa trwających obietnic są wspólne dla podłączonych
pól w obrębie jednej strony/sesji dokumentu. Pusty NIP też jest zapamiętywany.
Pełne przeładowanie strony zeruje cache. Błąd odczytu zostawia pustą kolumnę;
nowe wygenerowanie wyników pozwala ponowić odczyt. Dla jednego renderowania
odczyt następuje raz, tylko dla widocznych wierszy po `autocompleteopen`.

Adapter deleguje do oryginalnego `_renderItem`, zachowuje element menu,
dane pozycji, callbacki i zdarzenia widgetu. Dodaje wewnątrz niego nazwę
i NIP, marker `data-asystent-nip` oraz układ grid z prawą kolumną 10ch.
NIP jest normalizowany do cyfr wyłącznie do prezentacji. Długa nazwa
ma ellipsis i title. Nie powstaje nowy MutationObserver; kolejne listy
są obsługiwane przez renderer i zdarzenie otwarcia. Nową instancję po
wymianie formularza musi podłączyć potwierdzony adapter CRM.

## Testy i ograniczenia

`node testy/wybor-klienta.cjs` używa lokalnych jQuery/jQuery UI i Chrome,
z blokadą sieci. Sprawdza nazwę/NIP, prawą kolumnę i pełne cyfry,
normalizację, brak NIP, długą nazwę, podobne nazwy, nowe wyniki,
brak duplikatów po mutacji DOM i ponownym podłączeniu, cache,
deduplikację odczytów, kliknięcie NIP, strzałki/Enter, ponowne otwarcie
i wymianę formularza. To test adaptera na fixture, nie potwierdzenie CRM.

Wyniki: test adaptera zaliczony; 36/36 dotychczasowych testów logiki,
14/14 diagnostyki oraz testy przeglądarkowe panelu, programu, importu,
kalendarza, szablonów i podstawowego interfejsu zaliczone.
Składnia nowych skryptów i JSON manifestu poprawne.
Test importu przy równoległym uruchomieniu przekroczył czas kliknięcia
„Anuluj”; powtórzony osobno przeszedł. Testy przeglądarkowe odświeżyły
istniejące pliki podglądów w katalogu `testy`.

Zmienione/dodane pliki: `manifest.json`, `wybor-klienta.js`,
`wybor-klienta.css`, `testy/wybor-klienta.cjs`, `WYBOR_KLIENTA.md`.

Do podłączenia produkcyjnego potrzebne są: element pola i instancja widgetu,
potwierdzone mapowanie odpowiedzi autocomplete (ID, nazwa, NIP),
ewentualny istniejący odczyt NIP po ID oraz zdarzenie inicjalizacji
nowego formularza. Następnie trzeba sprawdzić hover, aktywną pozycję,
kliknięcie, klawiaturę i callbacki na rzeczywistym CRM.
