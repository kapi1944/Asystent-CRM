# Historia wydań Asystenta CRM

## Niewydane — V1

- Szkolenia i terminy: moduł dopasowań (tytuł, klient z NIP, trener po nazwisku, skróty miejscowości) z adapterem źródła CRM; bez adaptera brak wyszukiwania. Zob. `docs/v2/SZKOLENIA_DOPASOWANIA.md`.
- Wspólny system wizualny: tokeny CSS, hierarchia typografii i akcji, lokalne ikony SVG, karty, komunikaty, tabele, podsumowania i postęp.
- Style panelu wydzielone z JavaScript do plików, z zachowaniem Shadow DOM. Spójny wygląd konfiguracji, panelu bocznego i generatora.
- Widoczny fokus, natywne kontrolki, zawijanie tekstu i ograniczenie animacji. Logika F1–F5 i uprawnienia manifestu pozostają zachowane.
- Dokumentacja: `docs/v2/DESIGN_SYSTEM.md`. Wersja manifestu i archiwalna paczka F5 1.1.0 bez zmian.

## 1.1.0 — 2026-10-19

- F5: konfiguracja początkowa, wybór panelu, szablonów Semper i sprawdzenie połączenia.
- Nowe instalacje preferują panel boczny Chrome i tryb standardowy; automatyczne szablony wymagają włączenia. Wcześniejsze ustawienia pozostają zachowane.
- Tryb zaawansowany pokazuje diagnostykę, raporty techniczne i przypisania druków. Tryb interfejsu nie zmienia uprawnień CRM.
- Widoczna wersja z manifestu; lokalne zgłoszenie problemu z bezpiecznym raportem F3, podglądem i świadomym kopiowaniem.
- Instrukcje instalacji, aktualizacji, wycofania i odbioru przez dwie osoby; paczka ZIP według jawnej listy plików z sumami SHA256.
- Zachowano mechanizmy F1–F4: stabilizację, wspólny kontroler obu paneli, statusy i raporty oraz ochronę operacji hurtowych.

## 1.0.0 — stan przed F5

Wersja zastana w lokalnym `manifest.json`, zawierająca F1–F4. Brak potwierdzonej daty publicznego wydania i archiwalnej paczki 1.0.0. Historyczne opisy i wyniki etapów znajdują się w `docs/v2/`.

## Zasady numerowania

Źródłem wersji jest wyłącznie `manifest.json`: `X.Y.Z`. Nazwa etapu „CRM 2.0” nie jest numerem paczki.

- X: zmiana niezgodna z dotychczasowym działaniem lub ustawieniami.
- Y: nowe funkcje zgodne z dotychczasowym wydaniem (F5: 1.0.0 → 1.1.0).
- Z: poprawki istniejących funkcji.

Zmieniaj numer raz dla rzeczywiście przygotowywanego wydania. Testy, ponowne pakowanie i wysłanie tej samej paczki nie są nową wersją. Nie podmieniaj zawartości paczki już przekazanej pracownikom pod tym samym numerem.
