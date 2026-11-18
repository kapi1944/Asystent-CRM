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

Bez adaptera panel pokazuje „wyszukiwanie nie jest podłączone” i niczego nie wybiera.
Nie powstaje automatycznie żaden klient, tytuł ani uczestnik; zapis terminu pozostaje ręczny.
Testy: `node --test testy/szkolenia-dopasowania.test.cjs` (logika, nie dowód działania w CRM).
