# Asystent CRM 2.0 — F2: dwa tryby panelu

Data: 2026-10-16. Baza: lokalny stan po F1. Katalog nadal nie ma `.git`;
nie można potwierdzić gałęzi ani diffu względem `kapi1944/Asystent-CRM`.
Nie tworzono projektu/repozytorium, nie resetowano plików i nie wykonano commit/push.

## Architektura

**Jedna instancja Asystenta na dokument karty CRM, dwa sposoby prezentacji.**
Istniejący panel.js zachowuje kontroler operacji, listę, poprawki, porównanie,
przypisania i UI w Shadow DOM. kontroler-panelu.js udostępnia ten kontroler
drugiemu widokowi, sprawdza kontekst i przygotowuje opis jego interfejsu.
Nie powstał drugi parser, importer ani moduł diagnostyki.

| Plik | Odpowiedzialność |
| --- | --- |
| panel.js | Istniejąca instancja operacji, stan roboczy, oryginalny widok pływający i jego gesty; niewielki interfejs dla wspólnego kontrolera |
| kontroler-panelu.js | Powiązanie z dokumentem i kontekstem formularza, walidacja poleceń, prezentacyjna migawka kontrolek i przekazanie zdarzeń do tej samej instancji |
| sidepanel.html/js/css | Natywny widok Chrome: prezentacja, kolejka zdarzeń, informacja o karcie/połączeniu i powrót do pływającego; bez logiki biznesowej |
| tlo.js | Otwarcie/zamknięcie sidePanel, obsługa ikony, router Port → konkretna karta, kontrola aktywnej karty i unieważnianie spóźnionych odpowiedzi; nadal otwiera generator |
| dom.js | Faktyczny odczyt i modyfikacja CRM w content script; rozszerzona kontrola kontekstu pustych rekordów |
| uczestnicy.js, zgloszenia.js, diagnostyka.js, dokumenty.js | Dotychczasowe wspólne implementacje, bez przepisywania |

Panel boczny otrzymuje opis **UI Asystenta**, nie HTML dokumentu CRM ani jego
referencje DOM. Renderuje dozwolone znaczniki i atrybuty przez createElement
i textContent; nie wykonuje handlerów z wiadomości. Linki w jego widoku wywołują
oryginalną kontrolkę na stronie. Raport jest kopiowany w kontekście panelu,
aby zachować gest użytkownika dla schowka.

To celowe, lokalne rozdzielenie prezentacji i operacji. Nie przeniesiono wszystkich
funkcji z panel.js do nowych plików tylko w celu zmiany struktury projektu.
Ukryty widok źródłowy pozostaje częścią tej samej instancji kontrolera.

## Przepływ komunikatów

1. Kliknięcie ustawienia/przycisku w panelu pływającym wysyła runtime.sendMessage
   z żądaniem `otworz`. Worker sprawdza własne rozszerzenie i nadawcę z CRM.
   Wywołuje sidePanel.open({ windowId }) przed jakimkolwiek await.
   Ikona ma action.onClicked wywołujący ten sam mechanizm.
2. sidepanel.html łączy się Port `asystent-panel-boczny` i ustala ID swojego okna.
   Worker przyjmuje Port tylko z własnego, natywnego dokumentu panelu; karta
   otwarta ręcznie pod adresem sidepanel.html nie uzyskuje sterowania.
3. Worker ustala aktywną kartę w tym oknie i przez tabs.sendMessage pyta jej
   kontroler o stan. Brak content script oznacza nieaktywny panel z komunikatem.
4. Kontroler czeka na inicjalizację ustawień, wiąże sesję widoku, ukrywa panel
   pływający i zwraca kontekst oraz prezentacyjną migawkę wspólnego UI.
5. Polecenia widoku mają ID karty, dokumentu, kontekst formularza, klucz kontrolki
   i rosnący numer. Worker sprawdza kartę ponownie przed przekazaniem; kontroler
   ponownie sprawdza dokument, kontekst, sesję, widoczność karty i kontrolkę.
   Nie przyjmuje dowolnych selektorów ani kodu do wykonania.
6. Widok szereguje zdarzenia, łączy oczekujące wpisy input tego samego pola
   i nie ponawia automatycznie poleceń po błędzie. Numer chroni przed replay.
   Kolejne migawki aktualizują UI i postęp. Kontrolki rekordów mają stabilny klucz
   związany z obiektem osoby, dzięki czemu blur i kliknięcie zamiany nie gubią celu.
   Wybór trybu jest dostępny po potwierdzeniu kolejki zdarzeń; nie wymaga końca
   całego importu. Drugie kliknięcie już zablokowanego przycisku nie uruchamia akcji.
7. Co sekundę widok odpytuje o stan, gdy nie czeka na polecenie. Zmiana karty,
   początek nawigacji i zamknięcie karty unieważniają wcześniejszą generację
   komunikacji. Spóźniona odpowiedź poprzedniej karty nie zastąpi aktualnego widoku.
8. Powrót najpierw blokuje panel boczny, następnie pokazuje pływający i wywołuje
   sidePanel.close({ windowId }), jeśli jest dostępne. Bez close pozostaje
   nieaktywny dokument z informacją o trybie pływającym. Ponowne jawne otwarcie
   wysyła `wznowWidok`, aby odnowić połączenie także takiego dokumentu.

Port zawiera tylko stan bieżącej karty. Worker nie przechowuje globalnej listy
uczestników ani nie kopiuje jej do storage. Po utracie Port sterowanie jest
blokowane; wymagane jest jawne „Połącz ponownie”. Timeout odpowiedzi wynosi 5 s.

## Stan i przełączanie

- Ustawienie: `chrome.storage.local.asystentUstawienia.trybPanelu`, wartości
  `plywajacy` / `boczny`. Brak lub nieznana wartość starszych danych daje pływający.
  Pozostałe ustawienia są odczytywane i zapisywane dotychczasowym mechanizmem.
- `pozycjaPanelu`, `rozmiarPanelu` i `zwiniety` nadal dotyczą wyłącznie widoku
  pływającego. Ukrycie dla sidePanel nie przelicza ich na rozmiar bocznego.
  Powrót koryguje pozycję do aktualnego viewportu.
- Lista, wynik, ręczne poprawki, wybór kolumn, zgody mapowania, konfiguracja,
  oczekiwania i wznowienie należą do instancji karty CRM. Przełączenie widoku
  nie tworzy kontrolera ponownie. Rozpoczęty import nadal wykonuje ta sama instancja.
- Kontroler pozostaje w karcie również po zamknięciu sidePanel. Zamknięcie nie
  pokazuje samoczynnie nakładającego się panelu pływającego. Ponowne otwarcie
  przez ikonę lub istniejący przycisk widoku przywraca dostęp do stanu.
- Ustawienie trybu jest wspólną preferencją rozszerzenia. Przełączenie nie rozsyła
  poleceń do wszystkich kart i nie przenosi ich list. Efektywny widok jest wiązany
  oddzielnie z każdą kartą i oknem Chrome.
- **Pełny reload CRM tworzy nowy dokument i nowy stan roboczy**. Zapisany tryb
  wraca, a sidePanel nawiązuje połączenie z nowym kontrolerem. Niezapisane listy
  i poprawki nie są odtwarzane po reloadzie; nie dodano trwałego magazynu danych
  osobowych. Istniejący, jawnie zachowany import oczekujący zachowuje TTL z F1.
- UI pokazuje „przekazywanie zmian…” do potwierdzenia kolejki. Zmiana karty lub
  kontekstu przed potwierdzeniem może odrzucić oczekujące zdarzenia; nie są
  przekierowywane do nowej karty ani wykonywane automatycznie po powrocie.

## Kontekst i ochrona formularza

Kontekst obejmuje losowy identyfikator dokumentu, pełny URL, tożsamość formularzy
form#forma i wartości ukrytych params[id], params[iid], params[opc]. Zmiana tych
elementów unieważnia stan zależny od terminu. Kontrola działa również przed
operacjami uruchamianymi w panelu pływającym.

Import, wznowienie, kolejne zapisy pól i puste rekordy sprawdzają kontekst
operacji. Nie zapisują do nowego terminu na podstawie starego podglądu.
Zmiana kontekstu podczas częściowej operacji zatrzymuje kolejne zapisy i wymaga
ręcznego sprawdzenia już wpisanych pól. Nie wykonuje się rollbacku do nowego
kontekstu. Pozostaje dotychczasowa blokada równoczesnego importu i pustych rekordów.

Nie przebudowano formularzy CRM, parsera ani mechanizmu liczenia uczestników.
Znaczenie ID i nietypowe zmiany terminu w innych formularzach wymagają sprawdzenia
w rzeczywistym CRM. Rozszerzenie nie potwierdza zapisu serwera i nadal nie klika Zapisz.

## Chrome i uprawnienia

Manifest dodaje wyłącznie `sidePanel` do dotychczasowego `storage`, deklaruje
side_panel.default_path, action i minimum_chrome_version 116. Nie dodano `tabs`,
`activeTab`, `scripting`, nowych hostów ani zewnętrznych integracji.

API sidePanel jest dostępne od Chrome 114, ale programowe open wymaga Chrome 116
i gestu użytkownika. close jest dostępne od Chrome 141; kod sprawdza metodę przed
wywołaniem. Wykorzystywany jest globalny panel okna, dlatego close dostaje windowId
zamiast polegać na różnym między wersjami zachowaniu tabId. onOpened/onClosed
są używane wyłącznie jako potwierdzenie w teście aktualnego Chrome.
Źródło: [oficjalna dokumentacja Chrome sidePanel](https://developer.chrome.com/docs/extensions/reference/api/sidePanel).

W razie nieudanego otwarcia nadal dostępny jest pływający. Nie zapisuje się
powodzenia na podstawie samego kliknięcia. Pływający znika dopiero po połączeniu
natywnego widoku z kontrolerem. Nie ma drugiego elementu fixed udającego sidePanel.

## Weryfikacja

Środowisko: Windows, Node.js 24.17.0, lokalny Playwright, Google Chrome
**155.0.8059.40**. Testy stron nie łączyły się z CRM: odpowiedzi przechwytywano,
a rozwiązywanie nazw było zablokowane. Nie instalowano pakietów.

Wcześniejsze timeouty F1 nie potwierdzały niezgodności aplikacji z MV3.
Test z domyślnym profilem tymczasowym odtworzył błąd storage: odmowa rename pliku
bazy danych. Testy MV3 używają teraz nowego profilu w katalogu testów i rzeczywistego
CDP Extensions.loadUnpacked z flagą debugowania rozszerzeń. Profile są usuwane
po zamknięciu Chrome, wyłącznie po sprawdzeniu zakresu ścieżki. Nie używają profilu użytkownika.

`tryby-mv3.cjs` otwiera panel przez faktyczne sidePanel.open, obserwuje onOpened,
odnajduje jego osobny target Chrome i steruje nim przez CDP. Nie otwiera HTML
panelu jako zwykłej karty w celu pozorowania tego wyniku. Potwierdza również
rzeczywiste runtime/Port/tabs.sendMessage/storage oraz close/onClosed.

| Próba | Wynik | Zakres |
| --- | --- | --- |
| Testy jednostkowe istniejące + tryby.test.cjs | PASS 82/82 | 76 regresji + 6 testów routera, gestu otwarcia, replay, złej karty, błędów API i braku close |
| mv3.cjs | PASS | Rzeczywiste MV3, izolowany content script, storage, pamięć zwinięcia i zakres CRM |
| tryby-mv3.cjs | PASS | Natywny panel, 50 osób + 3 poprawki, oba widoki i zapis preferencji, edycja inline, wspólny autofill i redagowana diagnostyka |
| Kontekst wielu kart w tryby-mv3.cjs | PASS | Dwie karty, nowe ID bez zmiany URL, reload, wyjście poza CRM, zamknięcie karty, powrót do jej właściwego modelu |
| Utrata połączenia w tryby-mv3.cjs | PASS | Rzeczywiste rozłączenie Port, blokada UI, brak automatycznego pływającego, jawne ponowne połączenie |
| Import w tryby-mv3.cjs | PASS | Podwójne kliknięcie i przełączenie w trakcie operacji: dokładnie 50 osób, 49 kliknięć dodania wiersza, bez submit i bez trwałego zapisu listy |
| Testy przeglądarkowe po F1 | PASS | przegladarka, panel, diagnostyka (14/14), import, hurtowy-import, pusty-uczestnik, rozpoznanie-importu, program, kalendarz, szablony, wybor-klienta |
| Kontrola składni JS/CJS | PASS 34/34 | Wszystkie produkcyjne JS i testowe CJS |

Polecenia (ASYSTENT_PLAYWRIGHT wskazuje istniejący lokalny pakiet):

```powershell
node --test --test-isolation=none testy/logika.test.cjs testy/import.test.cjs testy/program.test.cjs testy/kalendarz.test.cjs testy/pusty-uczestnik.test.cjs testy/tryby.test.cjs
node testy/mv3.cjs
node testy/tryby-mv3.cjs
```

Obejrzano `testy/panel-boczny-podglad.png`, zapisany z rzeczywistego targetu panelu.
Istniejące testy odświeżyły też wcześniejsze obrazy podglądu. Brak konfiguracji
build/lint/typecheck — nie oznaczono tych czynności PASS.

## Ograniczenia i wynik etapu

**Wynik końcowy: PARTIAL.** Lokalne testy rzeczywistego panelu bocznego Chrome
mają wynik PASS. Pozostaje ręczna akceptacja w zwykłym profilu pracownika:
kliknięcie ikony na pasku Chrome, przycisk X natywnego panelu, wiele okien,
wybudzenie przeglądarki oraz rzeczywiste formularze, druki i zapis w CRM.
Obsługa action.onClicked została sprawdzona jednostkowo; nie deklaruje się
fizycznego kliknięcia ikony paska jako wykonanego testu.

Nie uruchamiano Chrome 116–140 ani 141; brak open/close i odrzucenie API
sprawdzono atrapami. Natywne open/close potwierdzono w Chrome 155.
Nie wykonano długotrwałego profilu wydajności dla 500 osób, awarii procesu
Chrome ani próby utrzymania niezapisanej listy przez pełny reload CRM.
Problem starego licznika listy terminów i pozostałe ograniczenia F1 pozostają
poza zakresem F2; nie są naprawiane przez zmianę trybu panelu.
