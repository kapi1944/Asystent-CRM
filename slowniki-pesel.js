(() => {
  "use strict";
  const dane = typeof module !== "undefined" ? require("./slowniki-pesel-dane.js") : globalThis.AsystentCRMDanePESEL;
  const pamiecImion = new Map(), pamiecNazwisk = new Map();

  function statystyki(rodzaj, nazwa) {
    if (!dane) return [];
    const klucz = nazwa.normalize("NFC").toLocaleLowerCase("pl-PL").trim().replace(/\s+/g, " ").replace(/\s*[-‐‑–]\s*/gu, "-");
    const prefiks = klucz.slice(0, 2);
    const pamiec = rodzaj === "imiona" ? pamiecImion : pamiecNazwisk;
    if (!pamiec.has(prefiks)) {
      const koszyk = new Map();
      for (const wiersz of (dane[rodzaj][prefiks] || "").split("\n")) {
        if (!wiersz) continue;
        const [koncowka, ...liczby] = wiersz.split("\t");
        koszyk.set(koncowka, liczby.map(liczba => parseInt(liczba, 36)));
      }
      pamiec.set(prefiks, koszyk);
    }
    return pamiec.get(prefiks).get(klucz.slice(2)) || [];
  }

  const slowniki = Object.freeze({
    wersja: dane?.wersja || null,
    pierwsze: nazwa => statystyki("imiona", nazwa)[0] || 0,
    drugie: nazwa => statystyki("imiona", nazwa)[1] || 0,
    nazwisko: nazwa => statystyki("nazwiska", nazwa)[0] || 0,
    stanPamieci: () => ({ imiona: pamiecImion.size, nazwiska: pamiecNazwisk.size })
  });
  globalThis.AsystentCRMSlownikiPESEL = slowniki;
  if (typeof module !== "undefined") module.exports = slowniki;
})();
