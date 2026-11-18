# F5 — przygotowanie do udostępniania

Wersja **1.1.0**, data przygotowania **2026-10-19**. Status: **kandydat do pilotażu**, przekazanie i publikacja wymagają decyzji właściciela. Nie przeprowadzono testu na komputerze Tomka ani testu zapisu na produkcyjnym CRM.

## Zakres

Kontynuacja F1–F4, bez nowego systemu kont, serwera, płatnych API i synchronizacji. Instalacja otrzymuje własne ustawienia w profilu Chrome. Konfiguracja jest dostępna przez Opcje rozszerzenia i przycisk w obu panelach, również po utracie połączenia. Nowa instalacja preferuje natywny panel boczny, a bez odpowiedniego API — pływający. Dotychczasowe zapisy wykluczają automatyczną inicjalizację; aktualizacja nie otwiera konfiguracji ani nie zmienia preferencji.

Nowe ustawienia w `asystentUstawienia`: `trybInterfejsu`, `konfiguracjaZakonczona`. Nowa instalacja ma standardowy interfejs i wyłączone automatyczne szablony do świadomego włączenia. Wcześniejsze wartości szablonów i diagnostyki pozostają zachowane; stara instalacja z włączoną diagnostyką domyślnie otrzymuje widoczność zaawansowaną. Tryb standardowy ukrywa raporty techniczne, diagnostykę i przypisania druków; nie zmienia praw użytkownika CRM.

## Pamięć i granica między użytkownikami

| Miejsce | Zawartość | Udostępnianie |
| --- | --- | --- |
| `chrome.storage.local/asystentUstawienia` | Tryb panelu, pozycja, wymiary, zwinięcie, szablony, diagnostyka, preferencje UI i ukończenie konfiguracji | Tylko dany profil i ID rozszerzenia |
| `asystentDomyslneUczestnika`, `asystentKolejnoscUczestnikow`, `asystentPozycjaLogo` | Ustawienia importu i logo | Tylko dana instalacja |
| `asystentHistoria` | Maks. 50 operacji, daty i liczniki | Bez nazw osób; nie przekazywać profilu Chrome |
| `asystentDane`, `asystentOczekujacyImport` | Rozpoznane dane zgłoszenia / jawnie zachowany import | Dane osobowe, TTL 2 h, kasowanie w aktywnym panelu lub przy następnym otwarciu |
| Pamięć karty CRM | Surowa wiadomość, lista, podgląd, stan operacji | Znika po odświeżeniu lub zamknięciu dokumentu |
| Pamięć karty konfiguracji | Opis, kroki i podglądy raportów | Bez trwałego zapisu; kopiowanie tylko przyciskiem |

Brak `storage.sync`, chmury, dziennika danych osobowych ani eksportu całej pamięci. Jeden profil Chrome współdzielony przez pracowników nie daje izolacji: wymagany osobny profil/komputer. Pamięć lokalna nie jest szyfrowana przez Asystenta; chronią ją uprawnienia profilu i komputera. Przy zamkniętych kartach lub wyłączonym rozszerzeniu wygasłe dane mogą fizycznie pozostać do następnego uruchomienia. Przed przekazaniem komputera usuń dane robocze i historię. Rozmiar natywnego panelu bocznego pozostaje ustawieniem Chrome.

## Przegląd bezpieczeństwa publicznego kodu

Przegląd lokalny obejmuje aktualne pliki produkcyjne, manifest, tekstowe pliki repozytorium i zawartość paczki. To kontrola zakresu wydania; brak metadanych `.git` uniemożliwia sprawdzenie historii, poprzednich commitów i faktycznego zdalnego repozytorium. Nie korzystano z internetu.

- W aktualnych plikach tekstowych nie znaleziono haseł, prywatnych kluczy ani rzeczywistych tokenów. Przykłady/testy zawierają jawnie fikcyjne dane. Wynik nie obejmuje historii publicznego repozytorium ani treści historycznych obrazów testowych; obrazy nie wchodzą do paczki.
- Manifest ma tylko `storage` i `sidePanel`; brak `tabs`, `activeTab`, `cookies`, `scripting`, szerokich host permissions, `externally_connectable` i zasobów udostępnianych stronom. Nie dodano uprawnień w F5.
- Skrypty CRM uruchamiają się tylko pod `https://crm-semper.pl/cmr/wavepanel/*`. Lokalna konfiguracja i generator działają jako strony rozszerzenia. Sprawdzenie połączenia komunikuje się z istniejącymi content scripts i nie odpytuje serwera.
- Kod nie zawiera samodzielnych klientów HTTP, telemetrii, CDN ani automatycznego przesyłania raportów. Otwarcie CRM jest świadomą nawigacją; dotychczasowe przyciski CRM mogą uruchamiać własne akcje i żądania po działaniu użytkownika.
- Kanały konfiguracji i raportu sprawdzają ID oraz dokładny adres nadawcy. Raport F3 stosuje listę dozwolonych pól i kodów: bez wartości formularzy, adresów URL, identyfikatorów i surowych wyjątków. Nowy ekran ponownie filtruje odebrany raport. Pełna diagnostyka DOM pozostaje narzędziem zaawansowanym.
- Opis problemu i kroki są dowolnym tekstem użytkownika. Ich osobne kopiowanie jest świadomym działaniem; wspólne zgłoszenie wymaga dodatkowego zaznaczenia. Nie są automatycznie redagowane. Zrzuty ekranu wymagają samodzielnego sprawdzenia.
- Nie publikować w publicznym repozytorium raportów z danymi, profili Chrome, pamięci rozszerzenia, rzeczywistych formularzy, zrzutów klientów ani plików z poświadczeniami. Jeżeli sekret był wcześniej opublikowany, samo usunięcie pliku nie wystarczy: właściciel powinien unieważnić go i sprawdzić historię.

## Paczka wydania

Z katalogu projektu uruchom lokalnie w PowerShell:

```powershell
& .\narzedzia\przygotuj-wydanie.ps1
```

Nie zmieniaj firmowych zasad wykonywania skryptów. Jeśli polecenie jest zablokowane, poproś IT lub właściciela o przygotowaną paczkę.

Wynik: `wydania/Asystent-CRM-1.1.0.zip`, obok suma SHA256; katalog `wydania/Asystent-CRM-1.1.0` zawiera gotowe rozpakowane rozszerzenie. Lista plików jest jawna w skrypcie. Paczka zawiera kod, manifest, trzy instrukcje i CHANGELOG, a także `SUMY_SHA256.txt`. Nie zawiera testów, bibliotek testowych, obrazów, profili, danych lokalnych, narzędzi budowania ani metadanych repozytorium. Skrypt odmawia nadpisania istniejącego wydania i sprawdza sumy kopiowanych plików. ZIP nie jest podpisem wydawcy.

Nie ma builda, serwera aktualizacji ani automatycznej publikacji. Aktualizacja i wycofanie: [INSTALACJA.md](INSTALACJA.md). Zasady wersjonowania: [CHANGELOG.md](../../CHANGELOG.md).

## Weryfikacja lokalna F5

Wykonano w lokalnym Node.js 24.17.0 i Chrome 155.0.8059.40, bez internetu i bez żądań do serwera CRM:

- **91/91 testów jednostkowych PASS**, w tym inicjalizacja nowej instalacji z/bez API panelu, zachowanie starej pamięci i odrzucenie obcych nadawców.
- **39/39 plików JS/CJS** poprawnych składniowo (`node --check`).
- **14/14 skryptów przeglądarkowych PASS**: `przegladarka`, `panel`, `diagnostyka` (14 przypadków), `import`, `hurtowy-import`, `pusty-uczestnik`, `rozpoznanie-importu`, `program`, `kalendarz`, `szablony`, `wybor-klienta`, `mv3`, `tryby-mv3`, `udostepnianie`.
- `udostepnianie.cjs`: dwie osobne, czyste pamięci profilów i prawdziwe MV3, automatyczne otwarcie konfiguracji, preferowany panel boczny, blokada ukończenia bez połączenia, zapis wyboru i zakończenia, tryby UI, raport bez wartości pól/URL/hasła, jawne dołączanie opisu, kopiowanie, brak trwałego zapisu opisu, diagnostyka po zamknięciu CRM i brak nadpisania przy ponownym otwarciu opcji. Operacje schowka są przechwytywane w teście, bez zmiany schowka systemowego.
- `tryby-mv3.cjs`: rzeczywisty natywny panel boczny i wspólny stan F2–F4, przełączanie podczas importu, 50 osób, 49 kliknięć Dodaj i brak submit.
- Lokalna kontrola wzorców sekretów w **64 plikach tekstowych** (bez zewnętrznych bibliotek testowych): brak kandydatów. Kontrola manifestu: tylko dotychczasowe `storage` i `sidePanel`, dotychczasowy zakres CRM.
- Kontrola wizualna ekranu konfiguracji i pomocy: `testy/konfiguracja-f5.png` (syntetyczne dane, poza paczką).

Odtworzenie testów wymaga lokalnego Node.js, Playwright i Chrome; nie należy instalować ich z internetu w ramach tego etapu. Ustaw `ASYSTENT_PLAYWRIGHT` na istniejący pakiet albo `NODE_PATH` na lokalny katalog pakietów. Następnie:

```powershell
node --test --test-isolation=none testy/*.test.cjs
node testy/udostepnianie.cjs
node testy/tryby-mv3.cjs
```

Test czystej instalacji może sprawdzić także gotowy katalog paczki przez `ASYSTENT_PACZKA` wskazujące jego bezwzględną ścieżkę. Automatyczne profile właściciela i nowego użytkownika są profilami laboratoryjnymi, nie komputerem Tomka. Wyniki nie zastępują poniższych checklist odbioru.

## Ograniczenia

- Niezależna pamięć dotyczy profilu/ID instalacji, nie zalogowanego konta CRM. Współdzielenie jednego profilu pracowniczego nie jest obsługiwane jako osobne konta.
- Instalacja rozpakowana może być zabroniona politykami Chrome; nie gwarantujemy możliwości instalacji na zarządzanym komputerze ani obejścia blokad.
- Ustawienia/historia kilku kart tego samego profilu nie mają transakcyjnego scalania. Nie zmieniaj konfiguracji równocześnie w kilku kartach. Po zmianie panelu w Opcjach odśwież CRM.
- Testy DOM/MV3 nie dowodzą poprawności produkcyjnego zapisu, aktualnych adapterów, paginacji i dokumentów. Karta na drzwi z logo, pozycje logo i pozostałe ograniczenia F1–F4 wymagają weryfikacji w CRM. Wyszukiwanie klienta nie uzyskało nowego potwierdzenia produkcyjnego.
- Brak automatycznych aktualizacji, eksportu profilu i odzyskiwania danych po odinstalowaniu. Nie dostarczono poprzedniej, potwierdzonej paczki 1.0.0; kopię kodu trzeba zachować przed aktualizacją.

## Checklista odbioru — właściciel projektu

- [ ] Zdecydować o pilotażu i uzgodnić dozwolony sposób instalacji z IT.
- [ ] Zachować poprzedni kod przed aktualizacją; sprawdzić stałą ścieżkę i ID.
- [ ] Sprawdzić paczkę i sumę kontrolną, wersję 1.1.0 oraz instrukcje.
- [ ] Na swoim rzeczywistym profilu potwierdzić zachowanie wcześniejszych preferencji panelu, pozycji, rozmiaru, szablonów, importu i diagnostyki.
- [ ] Przeładować rozszerzenie, odświeżyć CRM i wyłączyć starego Pomagiera na czas odbioru.
- [ ] W dozwolonym środowisku CRM wykonać mały import, sprawdzić wynik, ręczny zapis i ponowny odczyt; sprawdzić Anuluj i brak niezamierzonego powtórzenia.
- [ ] Sprawdzić potrzebne druki, logo i kalendarz na rzeczywistym CRM.
- [ ] Uzgodnić prywatny kanał zgłoszeń i osobę pomagającą Tomkowi.
- [ ] Przekazać samą paczkę i instrukcje po decyzji właściciela; bez profilu, historii i formularzy.

## Checklista odbioru — nowy użytkownik (Tomek)

**Żadna pozycja poniżej nie jest oznaczona jako wykonana na komputerze Tomka.**

- [ ] Potwierdzić z IT możliwość lokalnej instalacji i używać własnego profilu Chrome.
- [ ] Zainstalować paczkę do stałego folderu i sprawdzić wersję 1.1.0.
- [ ] Przejść pięć kroków konfiguracji z własnym kontem CRM.
- [ ] Otworzyć panel boczny i pływający; wybrać wygodny tryb.
- [ ] Potwierdzić brak cudzej historii i danych formularzy.
- [ ] Ustawić rozmiar/pozycję panelu pływającego i opcje importu; odświeżyć CRM i sprawdzić ich zachowanie.
- [ ] Potwierdzić prosty widok standardowy i możliwość włączenia zaawansowanego bez zmiany uprawnień CRM.
- [ ] Przeprowadzić z właścicielem mały test na uzgodnionych danych, sprawdzić formularz przed ręcznym zapisem.
- [ ] Przygotować zgłoszenie problemu i przeczytać podgląd; sprawdzić, że nic nie wysyła się automatycznie.
- [ ] Poznać sposób ręcznej aktualizacji, zachowania ustawień i powrotu do zachowanej poprzedniej wersji.
- [ ] Zapisać datę odbioru, wersję Chrome, wersję rozszerzenia i zauważone problemy.

Decyzja o udostępnieniu: **niewykonana — pozostawiona właścicielowi**. Commit/push i publikacja: **niewykonane**.
