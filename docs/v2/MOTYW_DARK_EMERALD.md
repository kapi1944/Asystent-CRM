# Dark Emerald — korekta kontrastu, 10.11.2026

## ✅ Naprawione elementy

- Neutralne komórki tabel, również `.td`, `.tdr`, `.tdc2`, `.tbr`, inne klasy CRM, `bgcolor` i białe tła inline. Naprzemienne wiersze, hover i zaznaczenie mają ciemną paletę. Zaznaczenie zachowuje również obrys.
- Kolorowe tła statusów, hoteli i opiekunów pozostają rozpoznawalne. Istniejący moduł rozpoznaje teraz tła wynikające z klas CSS oraz alfa, a tekst i jego potomkowie dostają kolor odpowiedni do faktycznego tła. Obsługuje zmiany klas i stylów oraz stany interaktywne.
- Dekoracyjne obrazy tła wyłączone na rozpoznanych powierzchniach powłoki, tabel i formularzy oraz pseudoelementach powłoki. Nie ma globalnego usuwania obrazów; osobna próbka ikony obrazkowej pozostaje zachowana.
- Poprawione linki tabel, także z kolorem inline, NIP w Chosen, nieaktywne kontrolki, przyciski `submit`, granice przycisków, akcent checkboxów i wybrana data kalendarza.
- W panelach poprawione obramowania głównych przycisków, aktywne zakładki/segmenty i znak marki. Wspólna paleta pozostaje w jednym arkuszu.
- Deklaracje inline `!important`, których CSS rozszerzenia nie może pokonać, tracą priorytet wyłącznie dla kolidujących właściwości prezentacji. Wartości pozostają zachowane, a priorytety wracają w oryginalnym motywie i przy drukowaniu.

Nie zmieniono geometrii tabel, logiki formularzy, wyszukiwania, opiekunów, uczestników, dokumentów ani zapisywania danych. Motyw nadal działa wyłącznie ekranowo. Oryginalny wygląd, wydruki, ramki i rozpoznane dokumenty pozostają poza ciemnymi regułami.

## 🔎 Audyt źródeł

Przejrzano wszystkie arkusze CSS w głównym katalogu rozszerzenia, manifest, moduł motywu, mechanizmy wyróżnień i opiekunów oraz lokalne modele DOM i zasoby jQuery UI. Główne przyczyny:

1. Poprzednie selektory wykluczały wiersze i komórki posiadające klasy, przez co jasne tła CRM pozostawały pod jasnym tekstem.
2. Samo `background-color` nie usuwało dekoracyjnego `background-image`.
3. Rozpoznawanie tła ograniczało się do inline i `bgcolor`, pomijając klasy oraz przezroczystość.
4. Selektor ogólny pól miał większą specyficzność niż reguły `submit` i `disabled`.
5. Kolory linków inline i potomków kolorowych komórek mogły wygrywać z dziedziczonym kolorem tekstu.

Aktualnych oryginalnych arkuszy i HTML produkcyjnego CRM nie ma w repozytorium. Lokalna reprodukcja odtwarza znane selektory i celowe konflikty; nie jest kopią produkcji.

## 🎨 Ostateczna paleta

| Rola | Kolor |
| --- | --- |
| Aplikacja / parzysty wiersz | `#30373B` |
| Panel / tabela / nieparzysty wiersz | `#282D31` |
| Formularz / powierzchnia alternatywna | `#23282B` |
| Nagłówki | `#3D534C` |
| Tekst podstawowy | `#E9F0EC` |
| Tekst pomocniczy | `#B9C9C0` |
| Tekst nieaktywny | `#9BAFA3` |
| Link / hover linku | `#A2E6C4` / `#C5F5DB` |
| Przycisk / hover i zaznaczenie | `#22543B` / `#24583E` |
| Hover wiersza | `#394940` |
| Obramowanie | `#82988C` |
| Focus / akcent wyboru / granica przycisku | `#8DDBAF` |
| Sukces: tekst / tło | `#B8ECC7` / `#20432F` |
| Ostrzeżenie: tekst / tło | `#FFE0A3` / `#4D3C20` |
| Błąd: tekst / tło | `#FFBDBD` / `#502A2E` |
| Informacja: tekst / tło | `#B9DDFF` / `#253F55` |

Pozostawiono jaśniejsze obramowanie niż sugerowane `#55635D`: ciemniejsza propozycja ma tylko około 1,92:1 względem tła aplikacji. Granice przycisków używają koloru focus, ponieważ zwykłe obramowanie nie osiąga 3:1 na ich zielonym tle.

## 🧪 Kontrast i regresje

Nowy test: `node testy/motyw-kontrast.cjs`. Używa rzeczywistego Chrome i rozszerzenia MV3, lokalnych odpowiedzi oraz blokady zewnętrznych adresów. Korzysta z istniejącej instalacji Playwright, bez instalowania bibliotek.

Pomiary bazują na `getComputedStyle`, dziedziczeniu i składaniu kanału alfa oraz `opacity` z tłem przodków. Uwzględniają hover, active, focus, selected, checked, disabled, error, kolorowe komórki i dynamiczne zmiany. Akcent natywnego checkboxa jest porównywany z otoczeniem kontrolki; jego wewnętrzne malowanie sprawdzono na zrzucie. Obrazy tła są oznaczane do kontroli wizualnej, zamiast udawać pomiar ich pikseli.

| Element | Przed | Po | Wynik po |
| --- | --- | --- | --- |
| Neutralna komórka `.td` | 1,07:1 | 12,01:1 | PASS |
| Neutralna komórka z inną klasą CRM | 1,11:1 | 10,45:1 | PASS |
| Białe inline `!important` | 1,16:1 | 12,01:1 | PASS |
| Różowy status — tekst komórki | 2,29:1 | 7,93:1 | PASS |
| Link na granatowym statusie | 1,01:1 | 16,01:1 | PASS |
| Link w wierszu opiekuna | 1,29:1 | 16,23:1 | PASS |
| Status z alfa | 3,67:1 | 4,95:1 | PASS |
| NIP w Chosen | 2,00:1 | 8,64:1 | PASS |
| Wiersz hover | 1,07:1 | 8,24:1 | PASS |
| Zaznaczony wiersz | 12,01:1 | 7,14:1 | PASS |
| Obramowanie pola | 4,84:1 | 4,84:1 | PASS |
| Focus pola | 9,14:1 | 9,14:1 | PASS |

Pełne wyniki i kolory: [raport po](../../testy/motyw-kontrast/raport-po.md), [raport przed](../../testy/motyw-kontrast/raport-przed.md), [JSON po](../../testy/motyw-kontrast/po.json), [JSON przed](../../testy/motyw-kontrast/przed.json). Bazowe raporty zachowano sprzed edycji kodu. Ich oznaczenia „KONTROLA WIZUALNA” są konserwatywne; widoczne tekstury oceniono dodatkowo na zrzutach. Nie oznaczają pozytywnej oceny kontrastu.

| Zestaw | Wynik |
| --- | --- |
| Jednostkowe `node --test --test-isolation=none testy/*.test.cjs` | 175/175 PASS |
| `motyw-kontrast.cjs` | 107/107 pomiarów PASS |
| `motyw.cjs` | PASS — ustawienia, przełączanie bez przeładowania, synchronizacja, restart, formularze, geometria, druk, dokumenty, iframe i oba panele |
| `kalendarz-mv3.cjs` | PASS — prawdziwe MV3, klasyczny/ulepszony, pamięć i zachowanie dat |
| `opiekunowie.cjs` | PASS — kolory, filtry, AJAX, klawiatura, natywna nawigacja |
| `system-wizualny.cjs` | PASS — panel, przewijanie tabeli, fokus, kontrast i izolacja stylów CRM |
| `panel.cjs` | PASS — zmiana rozmiaru, przesuwanie, pamięć i małe okno |

Dziesięć modeli podstron sprawdzono przy 1280, 1440 i 1920 px: strona główna, szkolenia, szczegóły szkolenia, terminy, uczestnicy, klienci, dodawanie, edycja, kalendarze i generowanie dyplomów. Współdzielą komponenty testowe. Dodatkowy adres wydruku nie otrzymuje motywu. Testy obejmują przewijanie, otwieranie modelu Chosen, zachowanie wartości oraz przywracanie tekstur i priorytetów inline. Istniejący test motywu sprawdza również natywny panel boczny przy 320, 370 i 650 px.

## 📸 Porównanie A/B

A to **dotychczasowy Dark Emerald**, B to **poprawiony Dark Emerald**. W każdej parze użyto tych samych danych i wymiarów 1400 px wysokości. To lokalne modele z syntetycznymi danymi. Przejrzano zrzuty A/B oraz poprawione widoki w trzech szerokościach.

| Szerokość | A — przed korektą | B — po korekcie |
| --- | --- | --- |
| 1280 px | [A](../../testy/motyw-kontrast/przed-1280.png) | [B](../../testy/motyw-kontrast/po-1280.png) |
| 1440 px | [A](../../testy/motyw-kontrast/przed-1440.png) | [B](../../testy/motyw-kontrast/po-1440.png) |
| 1920 px | [A](../../testy/motyw-kontrast/przed-1920.png) | [B](../../testy/motyw-kontrast/po-1920.png) |

Widać tabelę szkoleń, pasek górny, filtry, formularz, kolorowe statusy, nawigację, kalendarz i otwarty panel pływający. Istniejące testy odświeżają także własne podglądy panelu i motywu.

## ⚠️ Rzeczywiste ograniczenia

- Nie łączono się z produkcyjnym CRM i nie wykonywano tam zapisów. Brak aktualnego produkcyjnego DOM i arkuszy ogranicza ocenę nieznanych klas, rzeczywistych ikon bitmapowych i wszystkich podstron. Wyniki nie są deklaracją pełnej zgodności produkcyjnego CRM z WCAG.
- Załączono opis tekstowy bez przywołanego zrzutu. Nie było również materiału referencyjnego Ultimate Pomagier 4.0; zachowano wskazaną paletę i istniejący układ.
- Chosen jest lokalnym modelem jego znaczników, bez produkcyjnej biblioteki i konfiguracji. Datepicker korzysta z dostępnego lokalnie jQuery UI.
- Nie powtarzano całej historycznej regresji. Poprzedni raport odnotowywał pięć niezależnych niezaliczonych zestawów: `tryby-mv3`, `udostepnianie`, `diagnostyka`, `logo`, `program`. Ten etap nie naprawia tych funkcji; wyniki powyżej dotyczą wymienionych uruchomień.
- W katalogu nie ma `.git`, więc nie można potwierdzić `main` ani sporządzić diffu Git. Nie utworzono gałęzi, commita, paczki ani push.

## 📁 Zmienione pliki

| Plik | Zakres |
| --- | --- |
| `motyw-dark-emerald.css` | Neutralne tabele, tekstury powłoki, linki, stany kontrolek, Chosen i wybrana data |
| `motyw-paleta.css` | Kolor hover linku i nieaktywnego tekstu; usunięcie zastąpionego, nieużywanego akcentu |
| `motyw-panel.css` | Granice przycisków, aktywne zakładki/segmenty, znak marki i checkboxy |
| `motyw-crm.js` | Rozpoznawanie oryginalnej kaskady, alfa, dynamicznych klas i tekstu potomków; odwracalne priorytety inline oraz ochrona druku |
| `testy/motyw-kontrast.cjs` | Automatyczny kontrast, regresje i porównanie A/B offline |
| `testy/motyw-kontrast/` | Raporty JSON/Markdown i sześć zrzutów przed/po |
| `docs/v2/MOTYW_DARK_EMERALD.md` | Niniejszy raport |

## Użycie

Opcje rozszerzenia → **Wygląd CRM**: Oryginalny, Dark Emerald lub Automatyczny. Wygląd panelu można ustawić niezależnie. Przełącznik słońca/księżyca w panelu zmienia motyw bez przeładowania formularza.

Po zmianie plików jednorazowo przeładuj rozszerzenie w `chrome://extensions` i odśwież otwarte strony CRM. Późniejsze przełączanie nie wymaga odświeżania.

Przykładowe uruchomienie lokalne z dostępną instalacją Playwright:

```powershell
$env:ASYSTENT_PLAYWRIGHT = 'C:\Users\madej\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\node_modules\playwright'
node testy/motyw-kontrast.cjs
```

Tryb `--przed` służy wyłącznie do zapisania stanu bazowego **przed edycją motywu**. Ponowne uruchomienie go na poprawionym kodzie zastąpiłoby archiwalne wyniki A.
