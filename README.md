# ASYSTENT CRM

Stan roboczy V1: [system wizualny i komponenty](docs/v2/DESIGN_SYSTEM.md).
Nowe style są w bieżącym katalogu projektu; archiwalny ZIP F5 poniżej zachowuje
wygląd wydania 1.1.0. Po aktualizacji plików przeładuj rozszerzenie i stronę CRM.

**Dark Emerald:** w Opcjach rozszerzenia → **🎨 Wygląd CRM** wybierz oryginalny,
ciemny lub automatyczny motyw oraz niezależny wygląd panelu. Przycisk ☀️ / 🌙
działa w panelu pływającym i bocznym bez odświeżania. Domyślnie CRM zachowuje
oryginalny wygląd. [Zakres, testy i lokalne porównanie A/B](docs/v2/MOTYW_DARK_EMERALD.md).

Aktualne wydanie: **1.1.0 — F5, kandydat do pilotażu dla współpracownika**.
Nowa instalacja preferuje panel boczny Chrome. Instrukcje F5 mają pierwszeństwo
przed historycznymi opisami i wynikami etapów poniżej:

- [Instrukcja użytkownika](docs/v2/INSTRUKCJA_UZYTKOWNIKA.md)
- [Instalacja, aktualizacja i wycofanie](docs/v2/INSTALACJA.md)
- [Paczka wydania, bezpieczeństwo i checklista dla dwóch osób](docs/v2/WYDANIE.md)
- [Historia wydań](CHANGELOG.md)

Paczka lokalna: `wydania/Asystent-CRM-1.1.0.zip`, przygotowanie:
`& .\narzedzia\przygotuj-wydanie.ps1`. Nie kopiuj profilu Chrome ani danych
roboczych do współpracownika. Test na komputerze Tomka pozostaje do wykonania.

Lokalne rozszerzenie Chrome Manifest V3, bez bundlera, npm i integracji zewnętrznych.
Zakres uruchamiania: `https://crm-semper.pl/cmr/wavepanel/*`.

Import uczestników używa dołączonych lokalnych słowników PESEL Ministerstwa Cyfryzacji
(stan 20.01.2026). Pobieranie danych i API portalu są używane wyłącznie przez narzędzie
przygotowania słowników, uruchamiane jawnie przy aktualizacji wydania. Import, wklejanie
i porównanie nie wymagają sieci. Audyt, źródła, pomiary, aktualizacja i przywracanie:
[słowniki PESEL](docs/v2/SLOWNIKI_PESEL.md). Archiwalna paczka 1.1.0 nie zawiera tej zmiany.

## Instalacja

1. Otwórz `chrome://extensions` i włącz **Tryb dewelopera**.
2. Wybierz **Załaduj rozpakowane** i wskaż ten katalog, zawierający `manifest.json`.
3. Odśwież otwartą stronę CRM. Po prawej stronie pojawi się panel ASYSTENT CRM.
4. Wyłącz wcześniejszy Pomagier na czas sprawdzania, aby dwa narzędzia nie modyfikowały tych samych pól.

Nie jest potrzebna kompilacja ani instalacja zależności. Wymagany jest Chrome 116+.
Uprawnienia to `storage` i `sidePanel`;
odczyt strony zapewnia content script ograniczony do adresów CRM. Service worker otwiera
lokalny generator w nowej karcie przez `chrome.tabs.create`, bez dodatkowego uprawnienia `tabs`.
Brak komunikacji sieciowej, kodu z CDN i dostępu do innych witryn.

## Dwa tryby panelu (F2)

W **Historia i ustawienia → TRYB WYŚWIETLANIA** wybierz panel pływający albo
natywny panel boczny Chrome. Panel boczny otworzysz także przyciskiem w ustawieniach
lub ikoną rozszerzenia. Przycisk **Wróć do panelu pływającego** przywraca dotychczasowy
widok. Oba widoki korzystają z tego samego stanu i operacji konkretnej karty CRM.
Przełączenie zachowuje listę i poprawki; pełne odświeżenie CRM tworzy nowy stan
roboczy. Po zmianie plików przeładuj rozszerzenie i stronę CRM.

Architektura, zgodność API i wyniki testów: [docs/v2/TRYBY_PANELU.md](docs/v2/TRYBY_PANELU.md).

F3: komunikaty mają wspólne kody i typy. W ustawieniach dostępny jest lokalny
raport serwisowy z podglądem przed skopiowaniem; panel boczny udostępnia go także
po utracie połączenia. Model liczników i lista kodów: [docs/v2/STATUSY_DIAGNOSTYKA.md](docs/v2/STATUSY_DIAGNOSTYKA.md).

## Personalizacja logo CRM

W **Opcjach rozszerzenia → PERSONALIZACJA CRM** zmień opcjonalną nazwę
i kliknij **Zapisz personalizację**. Podgląd i logo mają postać `🗿 CRM: [TOMEK]`.
Nazwa obsługuje polskie znaki, jest zamieniana na wielkie litery, porządkuje spacje
i usuwa wpisane nawiasy. Limit wynosi 24 znaki po normalizacji. Tekst trafia do
`textContent`, również gdy zawiera HTML. Pusta nazwa oznacza `UŻYTKOWNIK`.
Przy pierwszej instalacji F5 zapisuje `UŻYTKOWNIK`; opcjonalne imię można podać
od razu w tej samej konfiguracji. **Zapisz wybór** i **Zakończ konfigurację**
zapisują także bieżącą personalizację. Wcześniejsza instalacja bez klucza logo
korzysta z `KACPER`, bez automatycznego nadpisywania pamięci.

Personalizacja jest domyślnie włączona. Odznaczenie **Zastępuj oryginalne logo CRM**
i zapis przywracają oryginał, zachowując nazwę do ponownego włączenia. Ustawienia
`{ wlaczone, wyswietlanaNazwa }` są przechowywane osobno w
`chrome.storage.local.asystentLogoCRM`, tylko w danym profilu Chrome. Zmiana działa
bez odświeżenia we wszystkich otwartych kartach CRM, niezależnie od trybu panelu.
Nazwa pozostaje po odświeżeniu strony i zamknięciu przeglądarki.

Moduł `logo-crm.js` zachowuje element `#logo2`, jego atrybuty, miejsce w układzie
i obszar klikania. Dedykowana klasa ustawia przezroczystość oryginału, a nakładka
bez obsługi kliknięć wykorzystuje wolne miejsce nagłówka, zachowując rozmiary
Tampermonkey: CRM 48 px, nazwa 28 px, emoji 36 px, wysokość 50 px.
Nie przesuwa pozostałych elementów i kończy się przed sąsiednimi kontrolkami.
Pomniejszanie działa dopiero przy braku miejsca; bez rozpoznanego nagłówka
pozostaje ograniczenie do obszaru obrazka. Wyłączenie usuwa nakładkę i klasę.
Po znalezieniu logo obserwacja obejmuje jego otoczenie oraz bezpośrednie dzieci
przodków. Podczas oczekiwania na nagłówek sprawdzane są tylko dodane fragmenty DOM;
nie ma cyklicznego przeszukiwania strony. Wymiana nagłówka odtwarza jedną nakładkę.
Przewijanie i zmiana rozmiaru aktualizują pozycję w jednej klatce animacji.
Brak logo, strona z polem hasła lub brak dostępu do pamięci pozostawia
oryginalny wygląd. Moduł nie zmienia pól CRM, filtrów ani ich zdarzeń.

**Tampermonkey:** po migracji wyłącz sam stary mechanizm logo w skrypcie
„CRM Kacper — logo + filtry”. Jeżeli skrypt zawiera potrzebne filtry, zachowaj je
lub wyłącz cały skrypt dopiero po sprawdzeniu ich zastępstwa. Asystent nie zmienia
Tampermonkey. Wykrycie obcego `#kacper-crm-logo` usuwa własną personalizację
i zatrzymuje jej obserwację do końca życia dokumentu, aby uniknąć walki skryptów.
Po wyłączeniu starego mechanizmu odśwież kartę CRM.

Po dodaniu nowych plików **jednorazowo przeładuj rozszerzenie w `chrome://extensions`
i otwarte karty CRM**. Kolejne zmiany personalizacji działają bez przeładowania.
Archiwalna paczka 1.1.0 w `wydania/` nie zawiera tej nowej funkcji.

Testy lokalne (2026-10-19): `node --test --test-isolation=none testy/*.test.cjs`
— 106/106, w tym 15 nowych testów logo; `node testy/logo.cjs` — 20/20 scenariuszy
w rzeczywistym Chrome z Manifest V3 i lokalnymi odpowiedziami zamiast sieci.
Wymagają lokalnego Playwright jak pozostałe testy projektu.
Testy obejmują dwie karty, zmianę trybu panelu, wymianę nagłówka, brak logo,
HTML jako tekst, zachowanie formularzy, F5 i konflikt starego userscriptu.
Regresja: 14/14 dotychczasowych zestawów przeglądarkowych — `udostepnianie`,
`tryby-mv3`, `system-wizualny`, `mv3`, `przegladarka`, `import`, `hurtowy-import`,
`pusty-uczestnik`, `kalendarz`, `szablony`, `program`, `wybor-klienta`, `panel`,
`diagnostyka` (pliki `.cjs` w `testy/`).
Zrzuty: [KACPER](testy/logo-kacper.png), [TOMEK](testy/logo-tomek.png),
[długa nazwa](testy/logo-dluga-1100.png), [360 px](testy/logo-dluga-360.png),
[oryginał po wyłączeniu](testy/logo-oryginal.png),
[ustawienia](testy/logo-ustawienia.png), [ustawienia 360 px](testy/logo-ustawienia-360.png).
Sprawdzono kolory, brak kolizji z menu, pełny tekst po skalowaniu, brak poziomego
przewijania oraz niezmienioną geometrię formularza i nagłówka.
Selektor potwierdzono bez odświeżania w już otwartej, zalogowanej karcie CRM:
`#logo2` jest obrazem `IMG` wewnątrz `A`, w pływającym `DIV.logo`, około 185×37 px.
Dodatkowy test odtwarza tę strukturę, także po przeniesieniu pod pozycjonowanego
przodka i przy przewijaniu: [model zaobserwowanego układu](testy/logo-uklad-crm.png).
**Ograniczenie:** testy podmiany i zrzuty przedstawiają lokalne modele.
Nowego modułu nie przeładowywano w roboczych kartach użytkownika; wygląd po jego
uruchomieniu na wszystkich produkcyjnych podstronach wymaga końcowego sprawdzenia.

## Dostępne funkcje

- Przesuwalny panel Asystenta CRM: złap nagłówek „ASYSTENT CRM” lub zwiniętą belkę i przeciągnij. Pozycja jest zapisywana w `chrome.storage.local`, w `asystentUstawienia.pozycjaPanelu`. Odczyt, zmiana rozmiaru okna i rozwinięcie korygują pozycję do viewportu z marginesem 10 px. Kliknięcie nagłówka zwija panel, kliknięcie belki go rozwija; ruch od 5 px przesuwa bez zwijania. Osobny przycisk zwijania działa niezależnie. Przed pierwszym przesunięciem pozostaje dotychczasowa pozycja i wysokość; po przesunięciu wysokość wynosi maksymalnie 680 px, z przewijaną treścią i dopasowaniem do okna.
- Opcjonalny **Tryb diagnostyczny**: raport struktury tabel, formularzy, kontrolek i nawigacji bez wartości pól; kopiowanie JSON, redakcja danych i status MutationObserver. Instrukcja i checklista: [DIAGNOSTYKA_CRM.md](DIAGNOSTYKA_CRM.md).
- Reakcja na dynamiczny DOM i zmianę adresu bez odświeżenia. Panel ma izolowane style w Shadow DOM.
- Nawigacja na podstawie dokładnie opisanych, jednoznacznych odnośników **obecnych na stronie**. Brakujące lub wieloznaczne cele są opisane w panelu.
- Odczyt wybranej przez użytkownika tabeli oraz kolumn. Nagłówki „Imię”, „Nazwisko” i „Imię i nazwisko” pozwalają zaproponować kolumny; pozostałe wskazuje użytkownik.
- Porównanie faktycznej listy: normalizacja wielkości liter, spacji i Unicode NFC, dowolna kolejność osób i tokenów nazw, tabulatory, średniki, opcjonalna kolumna e-mail.
- Zielone zgodne rekordy, pomarańczowe kandydatury i duplikaty, czerwone brakujące rekordy, lista nowych osób i podsumowanie. Kolorowany jest cały wiersz.
- Nowe porównanie usuwa poprzednie oznaczenia. Zmiana danych lub struktury tabeli unieważnia wynik.
- Parser zgłoszeń w formacie jawnych par „Pole: wartość”, normalizacja dat, cen, telefonów, e-maili, NIP, kodu pocztowego i Tak/Nie.
- Podgląd rozpoznanych danych i przypisanie ich do pól klienta lub karty zgłoszenia. Propozycje są oceniane po etykietach, aria-label/aria-labelledby, id, name i jednoznacznym kontenerze. Każde przypisanie trzeba zaznaczyć przed uzupełnieniem.
- Obsługa input, textarea, select, checkbox i radio, natywne ustawienie wartości, zdarzenia input/change i podświetlenie. Brak automatycznego zapisu formularza.
- Lokalna historia dat i liczby rekordów/pól, maksymalnie 50 wpisów, z możliwością wyczyszczenia.

## Porównanie uczestników

1. Otwórz listę uczestników terminu szkolenia w CRM.
2. Wybierz właściwą tabelę i kolumny imienia/nazwiska.
3. Kliknij **Odczytaj wybraną tabelę** i sprawdź rozpoznaną listę.
4. Wklej faktyczną listę; jedna osoba w każdym wierszu.
5. Kliknij **Analizuj**, sprawdź podgląd i wybierz **Porównaj z CRM**.

Odczyt obejmuje tylko **widoczne, aktualnie załadowane wiersze**. Sprawdź filtry i paginację;
rozszerzenie nie pobiera kolejnych stron. Puste i niepoprawne listy nie uruchamiają oznaczania.
Nierozpoznany niepusty rekord zatrzymuje całe porównanie z numerem wiersza.
Scalone komórki i wielopoziomowe nagłówki wymagają osobnego adaptera.

Duplikaty zawsze wymagają weryfikacji. Dopasowanie przybliżone wymaga co najmniej jednego
identycznego tokenu i dokładnie jednego różnego tokenu, najwyżej 2 edycji Levenshteina,
stanowiących maksymalnie 25% długości zmienionego tokenu. Wiele kandydatur pozostaje widocznych;
algorytm nie wybiera zwycięzcy. Próg jest zachowawczą nową implementacją i wymaga kalibracji
na rzeczywistych danych. Polskie znaki są znaczące; ich pominięcie może dać pomarańczowy wynik.
E-mail z listy jest odczytywany, ale nie rozstrzyga tożsamości osób.

Porównanie nie usuwa, nie dodaje, nie zamienia i nie poprawia uczestników.

## Zgłoszenia i uzupełnianie

Przykład obsługiwanego formatu:

```text
Dane szkolenia:
Tytuł: Przykładowe szkolenie
Termin od: 02.10.2026
Termin do: 03.10.2026
Miasto: Poznań
Cena netto: 1 200,00 zł
Dane osoby:
Imię i nazwisko: Jan Kowalski
E-mail: jan@example.pl
Telefon: +48 123 456 789
Zgłaszający jest uczestnikiem: Tak
Dane firmy/faktury:
Firma: Przykładowa firma
Ulica: Przykładowa 1
Kod pocztowy: 12-345
Miasto: Warszawa
NIP: 123-456-78-90
Zgody:
Akceptacja regulaminu: Tak
```

Pełna lista rozpoznawanych określeń jest w `zgloszenia.js`. Parser nie zgaduje układu historycznych
wiadomości: nieobsługiwane etykiety, brak sekcji przy niejednoznacznych polach, sprzeczne wartości
i błędny format zgłasza jako problemy. Akapity bez par „Pole: wartość” są pomijane; uwagi
wielowierszowe i odmienne szablony maili wymagają rozszerzenia na podstawie rzeczywistego przykładu.
Daty są normalizowane do RRRR-MM-DD, cena do zapisu z kropką i dwoma miejscami dziesiętnymi.
Nie można potwierdzić zgodności tych formatów ze starym Pomagierem bez jego kodu.
Walidacja NIP sprawdza wyłącznie znaki i długość, **nie sumę kontrolną ani dane podatnika**.

Po odczycie wybierz zakres **Klient** lub **Karta zgłoszenia**, przygotuj przypisania i sprawdź
każde pole oraz jego obecną wartość. Zaznacz tylko sprawdzone przypisania. Uzupełnienie zastępuje
wartości wskazanych pól, ale formularz zapisujesz ręcznie. Nieaktualne pola, zmiana wartości po
podglądzie, wielokrotne przypisanie tego samego pola i niepasujące opcje select blokują operację.
Jeżeli CRM przebuduje formularz podczas wysyłania zdarzeń, operacja zatrzyma się i pokaże liczbę
już uzupełnionych pól; dane należy wtedy sprawdzić ręcznie.

## Pamięć

- `chrome.storage.local`: ustawienia panelu i logowania, historia bez danych osobowych, rozpoznane dane zgłoszenia z czasem ważności 2 godziny.
- Pamięć bieżącej strony: surowa wiadomość, lista faktyczna, wybór tabeli i wynik porównania.
- Dane zgłoszenia są usuwane po wygaśnięciu w otwartym panelu lub przy następnym uruchomieniu. Jeżeli wszystkie karty CRM są zamknięte, wygasły zapis może pozostawać fizycznie w pamięci rozszerzenia do kolejnego otwarcia CRM. Można go usunąć wcześniej przyciskiem **Usuń dane robocze**.
- Brak synchronizacji między komputerami i zapisywania HTML CRM. Wyłączenie rozszerzenia zatrzymuje również jego mechanizm wygasania.

## Struktura

```text
manifest.json                 zakres i pliki MV3
uczestnicy.js                 parser i porównanie list
zgloszenia.js                 pola zgłoszenia i normalizacja
dom.js                        ostrożny odczyt DOM i obsługa formularzy
diagnostyka.js                lokalny generator redagowanego raportu DOM
panel.js                      interfejs, obserwacja DOM i lokalna pamięć
wyroznienia.css               style oznaczeń z prefiksem asystent-crm-
Asystent_CRM_dokumentacja.md   dokumentacja źródłowa
AUDYT.md                      macierz funkcji i ograniczenia weryfikacji
testy/logika.test.cjs          testy logiki w Node.js
testy/diagnostyka.cjs          14 scenariuszy raportowania i prywatności
DIAGNOSTYKA_CRM.md             instrukcja zebrania raportów rzeczywistego CRM
testy/przegladarka.cjs         test skryptów na lokalnym DOM w Chrome
testy/mv3.cjs                  próba ładowania rozszerzenia przez flagi Chrome
testy/podglad.png              podgląd lokalnego testu
```

## Testy

### Domyślne szablony Semper

W sekcji **Historia i ustawienia** opcja **Domyślne szablony Semper** ma stan
ON/OFF (domyślnie ON). Zapis korzysta z istniejącego `chrome.storage.local`:
`asystentUstawienia.domyslneSzablonySemper`. Po zmianie plików przeładuj rozszerzenie
w Chrome i otwórz nowy formularz terminu.

Mapowanie potwierdzono w zalogowanym CRM 6 października 2026:

| Pole | Selektor oryginalnej kontrolki | Wartość opcji `semper` | Widget |
| --- | --- | --- | --- |
| Szablon listy obecności | `form#forma select[name="params[szab1]"]` | `7` | Chosen |
| Szablon dyplomu | `form#forma select[name="params[szab2]"]` | `13` | Chosen |

Odczyt `.value` zwraca identyfikatory `7` i `13`; etykieta obu opcji to `semper`.
Nie można zapisać dosłownego `semper` jako wartości tych kontrolek.
Nowy termin rozpoznajemy po ukrytych polach formularza: `params[opc]=add`,
pustym `params[iid]` oraz obecnym `params[id]` szkolenia. Edycja ma
`params[opc]=edit` i niepuste `params[iid]`. URL nie rozstrzyga trybu.

Moduł `szablony-crm.js` działa w MAIN, czeka na obie instancje Chosen i ustawia
tylko potwierdzoną pustą opcję `0` / `Brak`. Wywołuje jQuery `chosen:updated`
(potwierdzony handler widgetu), następnie natywne, propagowane `input` i `change`.
Śledzi również zmiany jQuery używane przez Chosen. Stan cyklu jest zapamiętany
przed wysłaniem zdarzeń. Wymiana fragmentu lub całego formularza dla tego samego
szkolenia w bieżącym dokumencie nie powoduje ponownego ustawienia. OFF zużywa
bieżący cykl; przełączenie na ON dotyczy następnego nowego formularza.
Zmiana użytkownika na `Brak` także pozostaje bez nadpisania.
Przy niedostępnej pamięci automatyczne ustawianie jest wyłączone.

Testy: `node testy/szablony.cjs` (lokalny Playwright, bez żądań sieciowych).
Sprawdzają ON/OFF, nowy termin/edycję, oba ręczne wybory, wcześniejsze wartości,
MutationObserver, wymianę formularza, wielokrotną inicjalizację, opóźnione Chosen
oraz zapis i odczyt przełącznika w istniejących ustawieniach.
Lokalny test używa atrapy API Chosen; rzeczywisty widget sprawdzono osobno w CRM.

Smoke test CRM: moduł uruchomiono diagnostycznie przez DevTools w istniejącej
sesji. OFF pozostawiło oryginalne kontrolki na `0`/`0`; ON dało `7`/`13`
i obie etykiety `semper`. Ręczny wybór `iist` dał `12`/`14` i przetrwał
mutacje Chosen oraz ponowną inicjalizację. Edycja zachowała `7`/`13`.
Nie zapisano żadnego terminu; po próbach wrócono do listy. Panel i storage
sprawdzono lokalnie; pełna próba panelu po przeładowaniu rozszerzenia w CRM
pozostaje do wykonania.

Testy logiki bez zależności:

```powershell
node --test --test-isolation=none testy/logika.test.cjs
```

Test przeglądarkowy wymaga dostępnego lokalnie Playwright i Chrome. Nie instaluje pakietów
ani nie łączy się z CRM: wszystkie żądania testowej strony są przechwytywane, rozwiązywanie
nazw domen jest wyłączone. Ścieżki można ustawić przez `ASYSTENT_PLAYWRIGHT` i `ASYSTENT_CHROME`.

```powershell
$env:ASYSTENT_PLAYWRIGHT = 'ścieżka do lokalnego pakietu playwright'
node testy/przegladarka.cjs
node testy/diagnostyka.cjs
node testy/panel.cjs
node testy/mv3.cjs
```

Wykonano: kontrolę składni wszystkich skryptów, 19 testów logiki (19/19) i testy panelu,
DOM, formularzy oraz pamięci na syntetycznej stronie w zainstalowanym Chrome 154.
Test skryptów stosuje imitację `chrome.storage`; osobna próba MV3 służy do sprawdzenia
rzeczywistego ładowania i pamięci rozszerzenia. Stan tej próby zapisano w `AUDYT.md`.

Etap diagnostyczny: 19/19 dotychczasowych testów logiki oraz 14/14 scenariuszy diagnostyki;
test panelu na syntetycznym DOM także przeszedł, łącznie z pamięcią przełącznika diagnostyki.
Próba MV3 przez flagi Chrome nadal nie pokazuje panelu — ręczne ładowanie wymaga sprawdzenia.

Etap przesuwalnego panelu (2026-10-05): test `testy/panel.cjs` zaliczony, w tym
cztery krawędzie, pamięć, resize, oba stany panelu, próg ruchu i anulowanie gestu.
Dotychczasowe testy logiki (19/19), diagnostyki (14/14) i przeglądarkowe również
zaliczone. Kontrola składni wszystkich JS/CJS poprawna; projekt nie ma konfiguracji
lintera. Próba MV3 nadal kończy się timeoutem oczekiwania na panel.

**Nie potwierdzono działania na rzeczywistym CRM.** Projekt nie zawierał Pomagier v2/v3
ani DOM CRM. Następny krok: załaduj rozszerzenie na CRM i zbierz raporty zgodnie z
`DIAGNOSTYKA_CRM.md`. Do wiernej migracji historycznych funkcji nadal potrzebny jest ich kod.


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

## Kalendarz — wdrożenie lokalne etapów 4–5 (2026-10-06)

Moduł `kalendarz.js` rozszerza istniejącą instancję jQuery UI; nie tworzy własnego
datepickera i nie ładuje bibliotek do CRM. `kalendarz-crm.js` rozpoznaje wyłącznie
rzeczywiste instancje na `input.hasDatepicker`, sprawdzając dane komponentu jQuery.
Manifest uruchamia te moduły w świecie MAIN przy `document_start`, ponieważ
izolowany świat dotychczasowego panelu nie ma dostępu do jQuery strony.

Zaimplementowano dwa kolejne miesiące (`numberOfMonths: 2`), świadome otwieranie
kliknięciem pola/przycisku albo Enter/strzałką w dół, blokadę programowego otwarcia
w `beforeShow` oraz odłączenie otwierania przez sam focus (`showOn: "button"`).
Inicjalizacja i obserwatory nie wywołują show ani focus. Nie ma opóźnionego hide.
Obsługa jQuery UI zachowuje zapis wartości, format, `onSelect`, `onClose`,
`onChangeMonthYear` i dotychczasowe wyróżnienia `beforeShowDay`; weekendy i daty
przeszłe pozostają wybieralne, a `minDate` jest usuwane. `beforeShow` zostaje
wywołane tylko dla świadomego otwarcia; jego ograniczenie minDate jest pomijane.

Style są ograniczone do `#ui-datepicker-div.asystent-crm-kalendarz`. Weekendowe
nagłówki i daty są przygaszone, wybrana data ma tło `#e6f4df` i tekst `#20351c`.
Wybranie ma priorytet nad weekendem/przeszłością; niewybrane dzisiaj ma biały
środek i delikatny obrys. Popup jest pozycjonowany względem prostokąta pola,
rozmiaru kalendarza, viewportu oraz scrollX/scrollY, po pokazaniu, zmianie DOM,
przewinięciu i resize. Przy braku miejsca pod polem przechodzi nad pole;
w bardzo małym viewportcie dostaje ograniczenie rozmiaru i własne przewijanie.
Zapisany lokalnie arkusz CRM zawiera ujemne marginesy -23px/-10px powodujące
nakładanie na pole; nadpisano je lokalnie dla kalendarza Asystenta.

Powiązanie Termin od/Termin do jest gotowe przez
`AsystentKalendarzCRM.podlaczTerminy(poleOd, poleDo)`. Adapter musi dostać
potwierdzone elementy DOM. Pusty Termin do otwiera miesiąc Termin od i następny,
bez wpisywania wartości. Nie dodano domniemanych selektorów produkcyjnych.

**Dowody CRM:** dostępna była wcześniej załadowana karta CRM w profilu
Kacper SEMPER. Odczyt wykazał jQuery 1.8.3, main.js oraz CSS jQuery UI 1.8.20.
Na tej karcie nie było API datepickera. Wejście przez rzeczywisty przycisk Dodaj
termin przekierowało do login.php. Sesja wygasła, więc dokładne pola, wersja JS
datepickera, przyczyna automatycznego otwarcia, działanie rozszerzenia w tym
formularzu i możliwość zapisu dat w CRM pozostają niepotwierdzone.
Obecny kod Asystenta nie zawierał otwierania ani focusowania pól dat; nie można
przypisać mu przyczyny produkcyjnego błędu bez źródła formularza.

**Test lokalny:** otwórz `testy/kalendarz.html` lub uruchom
`node testy/kalendarz.cjs` (Playwright, jak pozostałe testy). Fixture używa
prawdziwego jQuery UI 1.14.1 i jQuery 3.7.1 dostępnych lokalnie, z zapisanym CSS
CRM 1.8.20. Jest to test natywnego API, nie potwierdzenie nieznanej wersji
produkcyjnej. Biblioteki służą wyłącznie testom; nie pobierano ich z internetu.

Przetestowano reload/autofocus/focus/trigger/show bez świadomej akcji, otwieranie
i zamykanie, natywny przycisk i klawiaturę, nawigację, styczeń/luty,
grudzień/styczeń, pusty Termin do, wybieralne soboty/niedziele i daty przeszłe,
kolory oraz priorytet wybrania, dzisiaj, callback, idempotencję, formaty
yy-mm-dd i dd.mm.yy, zachowanie istniejącej wartości i altField podczas podłączania,
pozycję nad/pod polem, krawędzie, scroll, resize i mały ekran.
`node --test --test-isolation=none testy/kalendarz.test.cjs testy/logika.test.cjs
testy/program.test.cjs testy/import.test.cjs`: 36/36 zaliczonych testów.
Test przeglądarkowy kalendarza i dotychczasowy `testy/przegladarka.cjs` zaliczone.
Podgląd: `testy/kalendarz-podglad.png`.

## Kalendarz — podłączenie formularza CRM (2026-10-06)

Po ponownym zalogowaniu potwierdzono rzeczywisty formularz edycji oraz otwarto
formularz dodawania `szko_term_adm.php`. Mapowanie pochodzi z DOM edycji:

| Pole | Selektor | Typ / wrapper |
| --- | --- | --- |
| Termin od | `#forma #picker1 input#adm_czas[name="params[czas1]"][type="text"]` | text / td#picker1 |
| Termin do | `#forma #picker2 input#adm_czas1[name="params[czas2]"][type="text"]` | text / td#picker2 |

CRM błędnie opisuje oba wiersze jako „Termin od” i używa tego samego placeholdera.
Adapter sprawdza adres formularza, jednoznaczność selektorów i wspólny formularz.
Nie mapuje dat przez etykiety ani selektory fixture.

W świecie MAIN odczytano jQuery **1.8.3**, jQuery UI i Datepicker **1.8.20**.
`term.js` ustawia regionalizację polską i inicjalizuje inputy przez delegowane
`live('focus')` na wrapperach. Instancje są podłączane bezpośrednio do inputów,
dopiero przy fokusie. Format domyślny oraz odczytany z instancji to `yy-mm-dd`.
Formularz przechowuje wartości RRRR-MM-DD. Natywny wybór bez `onSelect` wysyła
jQuery `change`; adapter zachowuje ten mechanizm. Oryginalny link `#todo_del`
wywołuje `document.getElementById('forma').submit()` (POST).

Nowy test leniwej inicjalizacji odtworzył otwarcie przy programowym fokusie:
inicjalizator CRM dodawał natywny handler focus, zanim obserwator zdążył go
odłączyć. Adapter uruchamia istniejący inicjalizator przez `focusin` wrappera
w fazie capture focusu inputa i od razu stosuje istniejący moduł. Nie focusuje
pola, nie tworzy własnego datepickera, nie stosuje show→hide. Wcześniejszej,
samoczynnej akcji inicjującej focus w produkcji nie odtworzono; odczytany
starszy Pomagier nie zawierał wywołań focus ani show datepickera.

Pusty Termin do otrzymuje powiązanie z Termin od także przed inicjalizacją
datepickera pola od. Moduł wykorzystuje wtedy format i ustawienia istniejącej
instancji pola do (oba pola CRM korzystają z tych samych domyślnych ustawień).
Nie wpisuje wartości pola do ani nie dodaje ograniczenia minDate. CSS bez zmian.

Testy: **36/36** testów jednostkowych; przeglądarkowy kalendarz wraz z nowym
scenariuszem mapowania, leniwej inicjalizacji, pustego pola do otwieranego jako
pierwsze, zmiany roku i zdarzenia change — PASS, bez błędów JS.
Dotychczasowy test przeglądarkowy i panel — PASS. Import uczestników: początkowy
timeout przy Anuluj wystąpił przed zmianami; oddzielne powtórzenie — PASS.
Testy lokalne nadal używają jQuery 3.7.1 / jQuery UI 1.14.1 i CSS CRM 1.8.20.

**Test produkcyjny nowej wersji nieukończony:** Chrome po odświeżeniu formularza
nadal wykonuje poprzedni kod rozszerzenia (potwierdzono treść funkcji w MAIN).
Wymagane przeładowanie ASYSTENTA CRM w chrome://extensions, następnie formularza.
Nie zapisano testowego rekordu, nie zmieniono dat istniejącego terminu.
Nie potwierdzono jeszcze nowego adaptera na Datepicker 1.8.20, zapisu/ponownego
otwarcia, scroll/resize ani konsoli po wdrożeniu zmiany. Nie wykonano commit/push.

Po odzyskaniu sesji należy potwierdzić instancje pól w formularzu terminu,
podłączyć je przez gotowy adapter i wykonać checklistę na rzeczywistym CRM.
Należy także sprawdzić moment inicjalizacji jego datepickera: bezpośrednie
`show` wykonane przez CRM przed podłączeniem adaptera wymaga diagnostyki tamtej
inicjalizacji. Testy lokalne sprawdzają ochronę podłączonej instancji.
Przeładuj rozszerzenie w chrome://extensions przed sprawdzeniem nowych plików.

## Pusty uczestnik i autofill (2026-10-06)

W istniejącym panelu akcja **Wstaw pustego uczestnika** pojawia się tylko na
`klient_os_adm_all.php`, jeśli adapter potwierdzi widoczny formularz
`form#forma table#tab_zak` i komplet dostępnych pól każdego wiersza.
Selektory odczytano z rzeczywistego DOM CRM:
`params[imie][]`, `params[nazwisko][]`, `params[sta][]`, `params[kie][]`,
`params[tel1][]`, `params[tel2][]`, `params[mail][]`.
Natywna akcja to `a.add[title="Dodaj wiersz"]` w tej tabeli.

Model techniczny w `uczestnicy.js` powstaje przez `domyslneUczestnika` z wariantem
`pusty-uczestnik`: 46 podkreślników, nazwisko zawierające dokładnie jedną spację,
niezaznaczony kierownik i wspólne ustawienia domyślne importera. Parser nazw jest
pomijany. Znacznik źródła pozostaje w DOM Asystenta, bez dodatkowego pola POST.
Adapter i akcja w `dom.js` najpierw wybierają całkowicie pusty wiersz, następnie
wiersz bez nazwy z wyłącznie oznaczonymi wartościami domyślnymi. Prawdziwe dane
oraz poprzedni pusty uczestnik wykluczają ponowne wykorzystanie wiersza.
Nowy wiersz tworzy CRM po kliknięciu natywnego linku; oczekiwanie obsługuje
centralny MutationObserver panelu (limit 5 sekund). Formularz nie jest zapisywany.

`przygotujWartosc` i `wpiszWartosc` już zachowują surową wartość bez trimowania.
Setter wysyła input i change. Autofill oznacza tylko komórkę td zmienionego pola
klasą `asystent-crm-autofill-komorka` z tłem #e6f4df, bez obramowania i poświaty.
Ręczne input/change usuwa znacznik tylko tego pola i tło jego komórki.
Kolory wierszy porównania list pozostają odrębną funkcją.

Testy: `testy/pusty-uczestnik.test.cjs` (model i rozpoznanie),
`testy/pusty-uczestnik.cjs` (DOM i panel, natywne dodawanie, spacja w FormData,
zdarzenia, walidacja, dwa rekordy, ochrona danych, brak parsera/zapisu,
tło pojedynczych komórek, ręczna edycja, timeout i kontekst strony).
Podgląd lokalny: `testy/pusty-uczestnik-podglad.png`.

Panel udostępnia sekcję **Opcje pustego uczestnika** po rozpoznaniu formularza
`#forma` z metodą POST, trybem `add` i znacznikiem `szko_term_os_adm`.
Przycisk **Uzupełnij opcje pustego uczestnika** wpisuje status
`Potwierdzony: O/D/H/F`, e-mail osoby zgłaszającej `test@test.pl`, e-mail do
wysyłki faktury `test@test.pl` i usługę `usługa szkoleniowa`. Wartości można
zmienić w panelu przed wstawieniem. Dotyczą całego zgłoszenia; wybrane osoby
trzeba sprawdzić w CRM. Formularz pozostaje do ręcznego zapisania.
Pola są rozpoznawane po nazwach HTML, a domyślny status po wartości `107`
i etykiecie CRM. Puste adresy są pomijane. Nadpisanie wartości wymaga
potwierdzenia. Dla usługi szkoleniowej panel uzupełnia także PKWiU, jednostkę
miary i VAT w tym samym wierszu. Inną usługę wybierz z listy CRM.
Test lokalny: `testy/opcje-pustego-uczestnika.cjs`.

Próba rzeczywista: otwarto Dodaj wielu i potwierdzono DOM oraz akcję natywną.
Nowa akcja nie została przetestowana w produkcji: narzędzie nie udostępnia
obsługi chrome://extensions do przeładowania rozszerzenia. Nie zapisano rekordu,
nie sprawdzono zapisu na serwerze, listy po zapisie ani podglądu dyplomu.
Potwierdzona zielona otoczka rzeczywistego wiersza jest nakładana przez osobny,
aktywny stary Pomagier CRM. Nie zmieniono tego userscriptu; do sprawdzenia
wyłącznie nowego oznaczania należy go wyłączyć. Brak commit/push.

Wynik weryfikacji tej zmiany: **39/39** testów jednostkowych PASS;
`testy/pusty-uczestnik.cjs`, `testy/import.cjs`, `testy/przegladarka.cjs`
i `testy/panel.cjs` — PASS. Test przeglądarkowy odtworzył również podgląd
`testy/podglad.png`. Akceptacja na serwerze CRM pozostaje niezweryfikowana.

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

## Konfigurowalny kalendarz CRM (2026-10-19)

W **Opcje rozszerzenia → KALENDARZ CRM** wybierzesz tryb ulepszony/klasyczny,
wyszukiwarkę i każde z pól terminu, 1/2/3 miesiące oraz układ poziomy/pionowy.
Konfiguracja `asystentKalendarzCRM` pozostaje w lokalnej pamięci rozszerzenia.
Zmiana układu działa od następnego otwarcia popupu bez odświeżania CRM;
wyłączenie przywraca opcje i zachowanie oryginalnej instancji.
Domyślnie: ulepszony, dwa miesiące poziomo, wszystkie trzy lokalizacje włączone.
Rozpoznawane są wyłącznie istniejące instancje jQuery UI. Widok `szko.php?show=...`
pozostaje poza zakresem; zwykłe `szko.php` nie jest już pomijane.

Szczegóły, raport zmian, testy i ograniczenia: [Kalendarz CRM](docs/v2/KALENDARZ_CRM.md).
Nową wersję przeładuj w `chrome://extensions`, a następnie odśwież CRM.
Testy lokalne używają JS jQuery UI 1.14.1; aktualna zmiana wymaga jeszcze
potwierdzenia na produkcyjnym DOM i JS 1.8.20. Nie przeprowadzono testu produkcyjnego.
