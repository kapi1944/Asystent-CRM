# Asystent CRM — instrukcja użytkownika

Asystent pomaga przygotowywać dane w CRM SEMPER. Korzystasz z własnego, dotychczasowego konta CRM. Nie zakładasz dodatkowego konta Asystenta.

## Pierwsze uruchomienie

1. Po instalacji otworzy się karta konfiguracji. Jeżeli jej nie widzisz, wpisz w pasku adresu `chrome://extensions`, znajdź Asystenta CRM, wybierz **Szczegóły → Opcje rozszerzenia**.
2. Wybierz panel. Zalecany jest **Panel boczny Chrome**: otworzysz go ikoną Asystenta obok paska adresu, czasem pod ikoną puzzla. Panel pływający pojawia się wewnątrz strony CRM.
3. Pozostaw tryb **Standardowy**. Porównanie, podgląd importu, podsumowania i ustawienia są dostępne od początku. Opcjonalnie zaznacz automatyczny wybór szablonów Semper w nowych terminach. Kliknij **Zapisz wybór**.
4. Kliknij **Otwórz CRM SEMPER** i zaloguj się jak zwykle. Hasło wpisuj wyłącznie w CRM. Wróć do karty konfiguracji i kliknij **Sprawdź połączenie**.
5. Po potwierdzeniu kliknij **Zakończ konfigurację**. Wróć do CRM i odśwież jego stronę. Otwórz panel ikoną Asystenta.

Sprawdzenie połączenia oznacza, że rozszerzenie odpowiada w przynajmniej jednej otwartej karcie CRM tego okna Chrome. Nie sprawdza praw dostępu konta ani zapisu danych na serwerze. Przy kilku kartach diagnostyka konfiguracji opisuje pierwszą odpowiadającą kartę; do zgłoszenia konkretnego problemu zostaw otwartą jedną kartę CRM.

Brak połączenia: sprawdź logowanie, adres CRM i odśwież stronę. Po aktualizacji trzeba przeładować zarówno rozszerzenie, jak i stronę CRM.

## Codzienna praca

**Porównanie uczestników:** otwórz właściwy termin i listę, sprawdź filtry oraz strony listy. Wskaż tabelę i kolumny w sekcji **Tabela i kolumny CRM**, odczytaj tabelę, wklej listę i wybierz **Analizuj**, następnie **Porównaj z CRM**. Pomarańczowe wyniki wymagają sprawdzenia. Analiza sama nie dodaje uczestników.

**Dodawanie hurtowe:** wklej listę, wybierz kolejność danych i przygotuj podgląd przyciskiem **Dodaj uczestników hurtowo**. Sprawdź imiona, nazwiska, e-maile, duplikaty i liczbę osób. Dopiero osobne **Dodaj N uczestników** wpisuje dane do formularza. Niepewne pozycje popraw lub wyklucz. Sprawdź też dane zastępcze w ustawieniach importu.

**Przerwanie:** **Anuluj** zatrzymuje kolejne czynności. Wpisane dane pozostają w formularzu. Sprawdź je przed ponowieniem; nie uruchamiaj tej samej operacji w kilku kartach. Po odświeżeniu nie zakładaj, że Asystent rozpozna wcześniej dodane, niezapisane rekordy.

**Zgłoszenie z e-maila:** wklej treść, odczytaj dane i sprawdź podgląd. Przy uzupełnianiu zaznacz tylko sprawdzone pola. Zastąpienie wartości w formularzu nie oznacza zapisu CRM.

**Zapis:** po operacji sprawdź formularz i użyj przycisku zapisu w CRM. Komunikat o uzupełnieniu pól nie potwierdza zapisu na serwerze. Porównanie obejmuje wyłącznie widoczne, wczytane rekordy.

## Ustawienia i prywatność

**Personalizacja logo CRM:** otwórz **Opcje rozszerzenia → PERSONALIZACJA CRM**.
Wpisz opcjonalną nazwę i kliknij **Zapisz personalizację**. Podgląd, np.
`🗿 CRM: [PAWEŁ]`, dodaje nawiasy i polskie wielkie litery, porządkuje spacje
i ogranicza nazwę do 24 znaków. Puste pole daje `UŻYTKOWNIK`. W nowej instalacji
możesz podać nazwę już podczas F5; **Zapisz wybór** również ją zapisuje.
Wcześniejsze instalacje bez ustawienia nazwy zachowują domyślne `KACPER`.
Zmiana pojawia się bez odświeżania we wszystkich kartach CRM tego profilu,
w obu trybach panelu. Ustawienia pozostają po odświeżeniu i zamknięciu Chrome,
w osobnym kluczu `asystentLogoCRM` pamięci lokalnej rozszerzenia.
Odznacz **Zastępuj oryginalne logo CRM** i zapisz, aby natychmiast przywrócić
oryginał; ponowne włączenie zachowuje nazwę. Długie nazwy są pomniejszane do
dostępnego miejsca nagłówka.

Wyłącz stary mechanizm logo w Tampermonkey „CRM Kacper — logo + filtry”.
Pozostałe czynności tego skryptu zachowaj, jeżeli nadal ich potrzebujesz.
Asystent ich nie przenosi ani nie wyłącza. Po wykryciu starego logo personalizacja
Asystenta ustępuje mu do odświeżenia strony. Po instalacji aktualizacji przeładuj
rozszerzenie i karty CRM; późniejsze zmiany nazwy nie wymagają przeładowania.

W **Historia i ustawienia** zmienisz tryb panelu, szablony i widoczność narzędzi. Panel pływający możesz przesunąć za nagłówek i zmienić jego rozmiar za krawędź. Szerokość natywnego panelu bocznego ustala Chrome.

Tryb **Zaawansowany** odsłania diagnostykę, szczegółowe raporty i przypisania druków. Nie daje nowych praw w CRM. Do codziennej pracy wystarcza tryb standardowy. Przypisania druków wymagają sprawdzenia przez właściciela projektu.

Każdy pracownik używa własnego profilu Chrome. Rozszerzenie nie synchronizuje preferencji, formularzy ani historii między komputerami. Osoby korzystające z tego samego profilu Chrome współdzielą jego lokalną pamięć — Asystent nie rozdziela wtedy użytkowników.

Historia zawiera daty i liczniki, do 50 wpisów. Usuniesz ją przez **Wyczyść historię**. Rozpoznane dane e-maila i jawnie zachowany oczekujący import mogą być zapisane lokalnie przez 2 godziny. Przy zamkniętych kartach lub wyłączonym rozszerzeniu fizyczny zapis może pozostać do następnego otwarcia CRM. Usuń go wcześniej przyciskami **Usuń dane robocze** i **Anuluj oczekujący import**. Zamknięcie lub odświeżenie karty usuwa niezapisane listy i opis problemu. Pamięć lokalna rozszerzenia nie jest szyfrowanym sejfem.

## Wersja i zgłaszanie problemu

Wersję zobaczysz w panelu, konfiguracji lub na karcie rozszerzenia w `chrome://extensions`.

1. Wybierz **Konfiguracja / Zgłoś problem**; działa również bez połączenia panelu z CRM. Alternatywnie otwórz Opcje rozszerzenia.
2. Opisz problem i kroki jego odtworzenia bez danych klientów.
3. Wybierz **Przygotuj bezpieczną diagnostykę** i przeczytaj podgląd. Raport zawiera wersję, stan rozszerzenia i liczniki, bez danych pól, adresów i identyfikatorów CRM.
4. Możesz osobno skopiować wersję, diagnostykę lub własne kroki. Wspólne zgłoszenie dołącza opis i kroki dopiero po zaznaczeniu świadomej zgody. Sprawdź podgląd i skopiuj.
5. Przekaż tekst właścicielowi projektu uzgodnionym kanałem. Asystent niczego nie wysyła automatycznie. Zrzuty ekranu sprawdź samodzielnie; nie publikuj nazwisk, kontaktów, haseł, tokenów ani danych firm w publicznym repozytorium.

Jeżeli schowek jest niedostępny, zaznacz tekst w podglądzie i naciśnij Ctrl+C.

## Kalendarz CRM

Otwórz **Opcje rozszerzenia → KALENDARZ CRM** (ten sam ekran otwiera przycisk
konfiguracji w obu panelach). Wybierz tryb, lokalizacje, 1/2/3 miesiące oraz
układ obok siebie lub jeden pod drugim. Sprawdź podgląd i kliknij **Zapisz kalendarz**.
Domyślnie działają dwa miesiące poziomo w wyszukiwarce i obu polach terminu.
Przy jednym miesiącu orientacja nie ma znaczenia.

Układ zmienia się przy następnym otwarciu kalendarza bez przeładowania CRM.
Tryb **Klasyczny** albo odznaczenie lokalizacji przywraca oryginalny komponent
od razu i zachowuje konfigurację do ponownego włączenia. Zmiana nie wpisuje dat
ani nie zapisuje formularza. Na małym ekranie przewijaj wnętrze popupu.
Ustawienia są wspólne dla panelu pływającego i bocznego, w tym profilu Chrome.
Kalendarz działa również przy zamkniętym panelu.

Obsługiwane są wyłącznie rozpoznane instancje jQuery UI; niezgodny kalendarz
pozostaje bez zmian. Szczegóły i ograniczenia: [Kalendarz CRM](KALENDARZ_CRM.md).
Po instalacji aktualizacji przeładuj rozszerzenie i stronę CRM; kolejne zmiany
konfiguracji nie wymagają odświeżania.
