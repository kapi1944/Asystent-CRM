# Szkolenia i terminy — dopasowania w CRM (adapter)

`szkolenia-dopasowania.js` zawiera czystą logikę dopasowań dla importu „Dodaj z tabelki”:
tytuł (jedno / wiele / podobne / brak), klient (identyczne nazwy = osobne rekordy z NIP,
zawsze ręczny wybór), trener (wyłącznie nazwisko; SEMPER, IIST, SD i liczby są pomijane)
oraz słownik jednoznacznych skrótów miejscowości (np. Gorzów Wlkp. → Gorzów Wielkopolski).

Moduł nie zna selektorów ani endpointów CRM. Wyszukiwanie w CRM zadziała dopiero po
zarejestrowaniu potwierdzonego adaptera:

```js
AsystentCRM.zrodloDopasowan = {
  tytuly:   async fraza => [{ identyfikator, nazwa }],
  klienci:  async fraza => [{ identyfikator, nazwa, nip, miejscowosc }],
  trenerzy: async fraza => [{ identyfikator, nazwa }]
};
```

Każde źródło przyjmuje frazę i opcjonalny `AbortSignal`. `undefined` oznacza niedostępne
źródło w bieżącym widoku. Pusta tablica oznacza zakończone wyszukiwanie bez wyników.
Panel odróżnia błąd wyszukiwania i brak odpowiedzi. Formularz terminu może dostarczyć
listę trenerów bezpośrednio z `select[name="params[tren][]"]`.

Adapter może także udostępnić:

| Funkcja | Wynik |
| --- | --- |
| `odnosnikTerminu(tytul)` | Istniejący odnośnik CRM do dodawania terminu wybranego tytułu. |
| `poleKlienta(termin)` | Oryginalny `select` z ID klientów albo pole ukryte z ID wybranego przez autocomplete. Pole „Nabywca” określa organizatora. |
| `ustawKlienta(termin, identyfikator)` | Dla autocomplete wywołuje potwierdzony mechanizm wyboru CRM. Po powrocie zgłoszone pole ukryte ma zawierać wybrane ID. |
| `terminy(dane, sygnal)` | Zweryfikowana lista rekordów z `identyfikator`, `identyfikatorSzkolenia`, `identyfikatorKlienta`, `data` i `grupa`. Pusta lista wymaga sprawdzenia także paginacji CRM. |
| `wynikZapisu(dane, sygnal)` | `status` oraz dla zapisu identyfikator rekordu i zgodne powiązania, daty oraz grupa. Statusy to `zapisano`, `odrzucono`, `interwencja` i `niepotwierdzony`. |

Brakuje produkcyjnej mapy wyników wyszukiwarki tytułów, kontrolki klienta
i odpowiedzi po zapisie. Panel zachowuje import podczas ręcznej nawigacji w tej
samej karcie. Brak potwierdzenia zapisu wymaga sprawdzenia w CRM.
Dane operacji pozostają w sesji Chrome i wygasają po dwóch godzinach.

`node --test testy/szkolenia-dopasowania.test.cjs` sprawdza logikę dopasowań.
`node testy/proces-terminu.cjs` sprawdza przebieg z załadowanym rozszerzeniem MV3
i lokalnie przechwyconymi stronami CRM.
