# Instalacja Asystenta CRM na drugim komputerze

Wydanie: **1.1.0**. Potrzebny jest Chrome 116 lub nowszy, dostęp do CRM SEMPER i zgoda organizacji na instalowanie lokalnych rozszerzeń. Asystent nie wymaga płatnych usług ani serwera.

## Najpierw sprawdź zasady firmy

Na zarządzanym komputerze tryb dewelopera lub **Załaduj rozpakowane** może być zablokowany. Jeżeli tak jest, przekaż sprawę administratorowi IT. Nie obchodź polityk i nie wyłączaj zabezpieczeń przeglądarki. Administrator musi wskazać zatwierdzony sposób instalacji. Sama paczka ZIP nie zapewnia dystrybucji firmowej ani automatycznych aktualizacji.

## Instalacja z paczki ZIP

1. Odbierz od właściciela projektu `Asystent-CRM-1.1.0.zip`. Nie kopiuj jego profilu Chrome ani katalogów pamięci przeglądarki.
2. Kliknij ZIP prawym przyciskiem i wybierz **Wyodrębnij wszystkie**. Przenieś zawartość folderu `Asystent-CRM-1.1.0` do stałego folderu, np. `Dokumenty\Asystent-CRM`. Bezpośrednio w nim powinien leżeć `manifest.json`. Folder musi pozostać na dysku; nie ładuj plików z okna archiwum ani tymczasowego pobrania.
3. Otwórz Chrome w swoim profilu. Wpisz w pasku adresu `chrome://extensions`.
4. Włącz **Tryb dewelopera**, kliknij **Załaduj rozpakowane** i wskaż stały folder zawierający `manifest.json`.
5. Powinna otworzyć się karta konfiguracji. Jeśli nie, na karcie rozszerzenia wybierz **Szczegóły → Opcje rozszerzenia**. Wykonaj pięć kroków opisanych w [instrukcji użytkownika](INSTRUKCJA_UZYTKOWNIKA.md).
6. Wyłącz wcześniejszy Pomagier na czas odbioru. Otwórz CRM i odśwież stronę. Dla nowej instalacji zalecany jest panel boczny Chrome, otwierany ikoną Asystenta przy pasku adresu.
7. Sprawdź wyświetlaną wersję: **1.1.0**.

Plik `Asystent-CRM-1.1.0.zip.sha256` zawiera sumę kontrolną ZIP. Właściciel lub IT może porównać ją poleceniem PowerShell `Get-FileHash -Algorithm SHA256 -LiteralPath 'ścieżka do ZIP'`. Suma potwierdza zgodność pliku, jeżeli otrzymano ją z zaufanego źródła; nie jest podpisem wydawcy.

## Aktualizacja z zachowaniem ustawień

1. Zakończ operacje w CRM, sprawdź i zapisz potrzebne formularze. Zamknij karty CRM. Usuń niepotrzebne dane robocze i oczekujący import przed zamknięciem.
2. Zapisz obecną wersję i ID z karty rozszerzenia w `chrome://extensions`. Zachowaj kopię dotychczasowego folderu z kodem w innym miejscu. Nie przekazuj tej kopii razem z profilem przeglądarki.
3. Rozpakuj nowe wydanie poza folderem instalacji. Skopiuj zawartość jego folderu do **tego samego stałego folderu**, z którego rozszerzenie jest już załadowane. Zastąp pliki.
4. W `chrome://extensions` użyj przycisku **Przeładuj** (okrągła strzałka) przy Asystencie. Nie klikaj **Usuń** i nie ładuj drugiego folderu jako nowego rozszerzenia.
5. Sprawdź wersję oraz to samo ID. Otwórz ponownie CRM i odśwież stronę. Sprawdź tryb panelu, rozmiar, pozycję, szablony oraz ustawienia importu.

Przeładowanie tego samego rozszerzenia zachowuje `chrome.storage.local`. Usunięcie rozszerzenia usuwa jego pamięć. Inny profil, komputer lub ścieżka ładowania może oznaczać inną instalację i inne ID. Rozszerzenie nie przenosi automatycznie ustawień między instalacjami. Nie eksportuj całej pamięci do współpracownika: zawiera także dane robocze.

Aktualizacje są ręczne. Nie ma Chrome Web Store, adresu aktualizacji ani mechanizmu dostarczania nowych plików.

## Powrót do poprzedniej wersji

1. Zakończ operacje, zapisz potrzebne formularze i zamknij CRM.
2. Zastąp kod w stałym folderze swoją zachowaną kopią poprzedniego wydania. Nie usuwaj rozszerzenia w Chrome.
3. Kliknij **Przeładuj**, otwórz CRM ponownie i sprawdź starszą wersję oraz ustawienia.
4. Jeżeli Chrome lub polityki firmy odmówią załadowania starszej wersji, zatrzymaj pracę i poproś właściciela lub IT o pomoc. Nie obchodź blokad.

F5 nie usuwa dotychczasowych kluczy ustawień; starszy kod może ignorować nowe preferencje. Nie ma dostarczonej archiwalnej paczki 1.0.0 ani gwarancji wycofania dowolnego przyszłego wydania. Bez zachowanej kopii poprzedniego kodu nie ma czego przywrócić. Sprawdź pozycję i opcje ręcznie po wycofaniu. Odzyskiwanie skasowanej pamięci po odinstalowaniu nie jest dostępne.

## Pomoc

Wybierz **Konfiguracja / Zgłoś problem** albo **Opcje rozszerzenia**, przygotuj podgląd raportu i przekaż go właścicielowi projektu. Instrukcja nie wymaga korzystania z narzędzi programistycznych ani GitHuba.
