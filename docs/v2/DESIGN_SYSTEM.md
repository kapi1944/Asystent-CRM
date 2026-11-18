# Asystent CRM 2.0 — system wizualny V1

V1 porządkuje istniejący interfejs F1–F5. Zachowuje operacje, adaptery CRM, lokalną pamięć i oba tryby panelu. Nie dodaje frameworka, fontów z internetu ani biblioteki ikon.

## Charakter i układ

Jasne, neutralne tło, białe karty i spokojne zielone akcenty. Wypełniony przycisk wskazuje główny krok, a pomocnicze narzędzia pozostają dyskretne. Dane wejściowe, podsumowanie i zatwierdzenie importu zachowują dotychczasową kolejność. Nawigacja i pomoc są pod sekcją uczestników. Narzędzia techniczne pozostają za przełącznikiem trybu zaawansowanego F5.

Nagłówek panelu pływającego pokazuje nazwę, wersję i znak osób. W panelu bocznym nazwa i informacje o połączeniu znajdują się w jego własnym nagłówku; kopia nagłówka panelu pływającego jest ukryta. Zwijanie, przeciąganie i zmiana rozmiaru zachowują mechanizmy F1–F4.

## Źródła stylów i izolacja

| Plik | Odpowiedzialność |
| --- | --- |
| `system-wizualny.css` | Jedno źródło tokenów, ikon i wspólnych komponentów |
| `panel.css` | Geometria, przewijanie, resize i układ obu paneli |
| `sidepanel.css` | Układ zewnętrznego nagłówka i raportu połączenia |
| `ustawienia.css` | Szerokość strony konfiguracji i odstępy jej sekcji |
| `program-generator.css` | Układ edycji programu, punktów i podglądu dokumentu |

Style nie są już zapisane w szablonie `panel.js`. Service worker odczytuje dwa stałe, lokalne pliki przez `chrome-extension://`, a panel umieszcza ich treść w swoim Shadow DOM. Arkusze są pamiętane na czas życia workera. Kontroler F2 przekazuje te same style do natywnego panelu wraz z dotychczasową migawką widoku. Wyjątki układu bocznego opisuje klasa hosta `.widok-boczny` w `panel.css`.

Konfiguracja, generator i zewnętrzna strona panelu bocznego ładują wspólny arkusz przez lokalny `<link>`. W `sidepanel.js` nie ma już sklejanych reguł CSS. Nie powstaje druga kopia stylów w repozytorium.

**Nie dopisuj `system-wizualny.css` ani `panel.css` do `content_scripts.css` w manifeście.** Ich selektory formularzy są przeznaczone dla Shadow DOM lub stron rozszerzenia. Nie mogą być stosowane do dokumentu CRM. Istniejące `wyroznienia.css`, kalendarz i wybór klienta nie zostały przeprojektowane. Nie dodano uprawnień ani `web_accessible_resources`.

## Kolory

Wspólne wartości są zadeklarowane jako CSS custom properties na `:root, :host`.

| Token | Wartość | Zastosowanie |
| --- | --- | --- |
| `--kolor-glowny` | `#246A42` | Główne akcje, zaznaczone kontrolki, pasek postępu |
| `--kolor-glowny-ciemny` | `#174E30` | Hover głównej akcji, fokus, liczby i akcenty |
| `--tlo` | `#F4F7F5` | Tło panelu i stron |
| `--tlo-karty` | `#FFFFFF` | Karty, pola, aktywny segment |
| `--tlo-delikatne` | `#EDF3EF` | Nagłówki tabel, komunikaty informacyjne |
| `--tekst` | `#243B30` | Tekst podstawowy |
| `--tekst-pomocniczy` | `#53675B` | Wskazówki, wersja, dyskretne akcje |
| `--obramowanie` | `#D5DFD8` | Karty, podziały, tabele |
| `--obramowanie-pola` | `#82978A` | Pola i przyciski pomocnicze |
| `--sukces-tlo` / `--sukces` | `#E6F4DF` / `#174E30` | Powodzenie i gotowe rekordy |
| `--ostrzezenie-tlo` / `--ostrzezenie` | `#FFF0DF` / `#754507` | Ostrzeżenia i niepewne dopasowania |
| `--ostrzezenie-akcent` | `#BA730D` | Akcent ostrzeżenia, nie drobny tekst na jasnym tle |
| `--blad-tlo` / `--blad` | `#FDEEEE` / `#A52A2A` | Błędy i działania ryzykowne |
| `--informacja-tlo` / `--informacja` | `#EDF3F8` / `#315879` | Rekordy już istniejące w CRM |

Cienie: karta `0 2px 8px #173e2608`, panel `0 12px 40px #173e2626`. Promień karty 12 px, panelu 14 px, pola i przycisku 8 px. Główne odstępy to 8 i 16 px; moduły dodają tylko potrzebną geometrię.

## Typografia

Stos systemowy: `system-ui, -apple-system, "Segoe UI", sans-serif`. Brak pobierania fontów.

| Element | Rozmiar / charakter |
| --- | --- |
| Nazwa w panelu | 18 px, grubość 700 |
| Tytuł strony konfiguracji / generatora | 28 px, interlinia 1.25 |
| Tytuł sekcji | 16 px w panelu, 18 px na stronie |
| Tekst podstawowy | 14 px w panelu, 16 px na stronach konfiguracji i generatora, interlinia 1.55 |
| Etykiety | 13 px, grubość 600 |
| Wskazówki i wersja | 13 px, spokojny kolor pomocniczy |
| Tabela i statusy rekordów | 13 px, interlinia co najmniej 1.4 |
| Liczba w podsumowaniu | 22 px, grubość 700 |

Brak ellipsis i sztywnych wysokości tekstu. Długie etykiety i komunikaty zawijają się przez `overflow-wrap: anywhere`.

## Przyciski

| Wariant | Klasa | Przykłady |
| --- | --- | --- |
| PRIMARY | `.glowny` | Analizuj, zatwierdzenie importu, uzupełnienie wskazanych pól, zakończenie konfiguracji |
| SECONDARY | Zwykły `button`, zachowana klasa `.drugi` | Przygotowanie podglądu, odczyt tabeli, kopiowanie, otwarcie CRM |
| DANGER | `.niebezpieczny` | Usunięcie danych roboczych, historii, modułu programu i anulowanie operacji |
| GHOST | `.dyskretny` | Pomoc, wyczyszczenie wyniku, powrót z panelu bocznego, zwinięcie panelu |

Domyślny przycisk jest pomocniczy. Nowa akcja nie otrzymuje automatycznie zielonego wypełnienia. Standardowa minimalna wysokość to 38 px. Kompaktowe przyciski tabeli mają 30 px, a kwadratowa zamiana pól 24 × 24 px i istniejącą nazwę dostępną dla czytnika.

Hover zmienia tło i obramowanie, fokus ma ciemnozielony obrys 2 px z odsunięciem 3 px. Disabled korzysta z natywnego `disabled`, obniżonej widoczności i kursora `not-allowed`; nie otrzymuje stanu hover.

## Pola i przełączniki

Input, textarea i select mają wspólną typografię, obramowanie i fokus. Tekst placeholdera ma czytelny kontrast. Pola tylko do odczytu mają delikatne tło. Pozostają natywne kontrolki, etykiety i zdarzenia `input/change`.

Przełączniki pozostają checkboxami: rozmiar 18 px, zielony akcent i klikalna etykieta na neutralnym tle. Nie dodano zamienników kontrolek CRM ani własnych widgetów formularzy.

## Karty, sekcje i zakładki

`section`, `details` i `.karta` tworzą tę samą rodzinę białych kart. Wewnętrzne `details` mają subtelnie inne tło. Natywny `summary` zachowuje obsługę Enter/Spacji; lokalny chevron wskazuje rozwinięcie.

`.zakladki` i `.segmenty` opisują grupę przycisków z aktywnym `aria-pressed=true`. Istniejący generator używa ich dla **Edycja / Podgląd**. Są to przyciski przełączające widok, nie nowy mechanizm nawigacji ani dodatkowa warstwa zarządzania stanem.

## Statusy i komunikaty

Komponent korzysta z istniejących atrybutów F3 `data-status-typ` i `data-status-kod`. Typy SUCCESS, WARNING, ERROR, INFO i DEBUG otrzymują kolor oraz czytelny nagłówek tekstowy, np. „Gotowe” i „Wymaga sprawdzenia”. Treść, kod, działanie i role dostępności nadal dostarcza model F3. Znaczenie nie opiera się wyłącznie na kolorze.

`.znacznik-statusu[data-stan]` oznacza gotowy rekord, istniejący rekord, duplikat, niepewną kolejność, możliwe dopasowanie, błąd lub pominięcie. Status zawsze zachowuje tekst. Kontroler panelu bocznego dopuszcza ten atrybut, więc oba widoki mają zgodną prezentację.

## Tabele i podsumowania

Tabela importu zachowuje kolumny i edytory F1–F4. Nagłówki mają neutralne tło, wiersze delikatne podziały. Minimalna szerokość to 620 px. Na wąskim panelu przewija się `.przewijanie-tabeli`, a nie cały panel. Nie zmieniono sposobu wpisywania ani odczytu danych CRM.

`.podsumowanie` pokazuje cztery metryki: wszystkie pozycje, do dodania, do sprawdzenia i pomijane. Wartości pochodzą z istniejącego `podsumujOcenyImportu`; nic nie jest ponownie interpretowane. Dokładny komunikat F3 pozostaje dostępny pod metrykami. Dwie kolumny działają także przy szerokości 320 px.

## Postęp

Natywny `<progress>` przedstawia istniejący postęp F4, ma nazwę dostępną i towarzyszący komunikat z licznikami. Przy tworzeniu wierszy jest nieokreślony; nie udaje procentu zakończenia zapisu serwerowego. Przy uzupełnianiu pokazuje liczbę wykonanych pozycji. Bez pozycji jest ukryty.

Synchronizacja panelu bocznego obejmuje tylko dodatkowy znacznik `progress` i jego wartości. Nie dodano drugiego kontrolera operacji. Zapis CRM nadal wymaga ręcznej akcji i osobnego sprawdzenia.

## Ikony

Siedem niewielkich, lokalnych ikon SVG w `system-wizualny.css`: osoby, dodawanie, wyszukiwanie, kopiowanie, usuwanie, pomoc i chevron. To własne proste ikony liniowe w siatce 24 × 24, wyświetlane zwykle jako 16 lub 20 px. Są zapisane jako lokalne adresy `data:` i stosowane jako maski w kolorze tekstu; nie wymagają sieci, paczki npm ani zasobów udostępnianych CRM.

Ikony przycisków są dekoracyjne i mają pustą treść pseudoelementu; opis zapewnia widoczny tekst. Znak marki ma `aria-hidden=true`. Istniejące przyciski bez pełnego tekstu zachowują `aria-label` i `title`. Nie stosuj samej ikony do nowej, nieopisanej akcji.

## Dostępność i weryfikacja

- Natywne pola, checkboxy, selecty, przyciski i details zachowują klawiaturę.
- Widoczny fokus, zawijanie tekstu, czytelne etykiety i tekstowe statusy.
- `prefers-reduced-motion: reduce` wyłącza przejścia i animacje, również przy zwijaniu panelu.
- `forced-colors` zachowuje obramowania i fokus w kolorach systemowych.
- Lokalne testy kontrastu sprawdzają minimum **4.5:1** dla tekstu głównego przycisku i komunikatów sukcesu, ostrzeżenia oraz błędu.
- `testy/system-wizualny.cjs`: rzeczywiste MV3, lokalne wczytanie CSS, panele **320 × 300, 370 × 680, 700 × 850**, fokus klawiatury, zawartość bez poziomego przepełnienia całego panelu, metryki, ograniczenie animacji, konfiguracja i generator przy **360 px**.
- Test izolacji potwierdza niezmienioną wartość, kolor tekstu, tło, obramowanie i rozmiar pisma syntetycznego pola CRM.
- Istniejący `testy/panel.cjs` nadal bada 29 przypadków resize oraz przeciąganie, pamięć, zwijanie, tabelę i edytory.
- `testy/tryby-mv3.cjs` sprawdza także rzeczywisty target panelu bocznego z viewportami **320 × 480 i 480 × 800**, zgodność oznaczeń rekordów oraz postęp tworzenia 49 brakujących wierszy i uzupełnienia 50 osób. Licznik zapisu formularza pozostaje równy zero.

Wynik lokalny V1: **91/91 testów jednostkowych, 15/15 skryptów przeglądarkowych i kontrola składni 41/41 plików JS/CJS — PASS**. Obrazy kontrolne są w `testy/v1-panel-*.png`, `testy/v1-boczny-*.png`, `testy/v1-ustawienia-360.png` i `testy/v1-generator-360.png`; pozostają poza paczką rozszerzenia.

Testy używają lokalnego Playwright i Chrome, bez dostępu do serwera CRM. Nie są pełnym audytem czytnika ekranu ani testem na komputerze Tomka. Weryfikację zwykłym oknem i rzeczywistym CRM należy wykonać po przeładowaniu rozszerzenia.

## Wersja i wydanie

V1 jest zmianą roboczą wyglądu. Nie zmieniono wersji manifestu i nie nadpisano przygotowanej paczki F5 `1.1.0`. ZIP F5 zachowuje poprzedni wygląd. Aktualny interfejs znajduje się w katalogu projektu; po przeładowaniu rozszerzenia i strony CRM działa z nowych plików. Skrypt przygotowania kolejnego wydania uwzględnia oba nowe arkusze i ten dokument. Nowy numer należy nadać przy rzeczywistym przygotowaniu kolejnego wydania.
