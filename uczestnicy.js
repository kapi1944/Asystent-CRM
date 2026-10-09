(() => {
  "use strict";

  function normalizujTekst(tekst) {
    return String(tekst ?? "").normalize("NFC").toLocaleLowerCase("pl-PL").trim().replace(/\s+/g, " ");
  }

  function normalizujLaczniki(tekst) {
    return tekst.replace(/(\p{L})\s*[-‐‑–]\s*(?=\p{L})/gu, "$1-");
  }

  function normalizujNazwe(nazwa) {
    const tekst = String(nazwa ?? "").normalize("NFC").replace(/\u00a0/g, " ").trim();
    if (tekst.includes("@")) return tekst;
    return normalizujLaczniki(tekst.replace(/^[\s,;]+|[\s,;]+$/g, "")).replace(/\s+/g, " ");
  }

  function kolumnyPrzecinka(tekst) {
    const czesci = tekst.split(",").map(czesc => czesc.trim());
    return czesci.length === 2 && /^\p{L}+(?:[-’']\p{L}+)*$/u.test(czesci[0]) &&
      /^\p{L}+(?:[-’']\p{L}+)*(?: \p{L}+(?:[-’']\p{L}+)*)*$/u.test(czesci[1]) ? czesci : [tekst];
  }

  function tokenyNazwy(nazwa) {
    return normalizujTekst(kolumnyPrzecinka(normalizujNazwe(nazwa)).join(" ")).split(" ").filter(Boolean).sort();
  }

  function kluczNazwy(nazwa) {
    return tokenyNazwy(nazwa).join(" ");
  }

  function parsujListe(tekst) {
    const osoby = [];
    const bledy = [];
    let kolejnoscKolumn = "auto";
    String(tekst).split(/\r\n?|\n/).forEach((wiersz, indeks) => {
      if (!wiersz.trim()) return;
      const fragmenty = wiersz.split(";").filter(fragment => normalizujNazwe(fragment));
      const wygladaJakOsoba = fragment => /^\p{L}+(?:[-’']\p{L}+)*(?: \p{L}+(?:[-’']\p{L}+)*)+$/u.test(
        kolumnyPrzecinka(normalizujNazwe(fragment)).join(" "));
      const rekordy = fragmenty.length > 1 && fragmenty.every(wygladaJakOsoba) ? (wiersz.match(/[^;]+;*/g) || []) : [wiersz];
      rekordy.filter(rekord => rekord.replace(/[\s,;]+/g, "")).forEach(rekord => {
        // Najpierw sklejamy łącznik, aby spacje przy nim nie udawały kolumn.
        const przygotowany = rekord.normalize("NFC").replace(/\u00a0/g, " ").split(/(\S*@\S*)/)
          .map(pole => pole.includes("@") ? pole : normalizujLaczniki(pole)).join("");
        const komorki = przygotowany.trim().split(/[\t;]| {2,}/)
          .flatMap(komorka => komorka.split(/(\S*@\S*)/)).map(normalizujNazwe).filter(Boolean)
          .flatMap(komorka => komorka.includes("@") ? [komorka] : kolumnyPrzecinka(komorka));
        const naglowki = komorki.slice(0, 2).map(normalizujTekst).join("|");
        if (["imię|nazwisko", "nazwisko|imię"].includes(naglowki)) {
          kolejnoscKolumn = naglowki === "imię|nazwisko" ? "imie-nazwisko" : "nazwisko-imie";
          return;
        }
        const maile = komorki.filter(komorka => /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(komorka));
        const nazwa = komorki.filter(komorka => !maile.includes(komorka)).join(" ").replace(/\s+/g, " ").trim();
        const tokeny = nazwa.split(" ");
        if (maile.length > 1 || tokeny.length < 2 || tokeny.length > 6 ||
            !tokeny.every(token => /^\p{L}+(?:[-’']\p{L}+)*$/u.test(token))) {
          bledy.push({ wiersz: indeks + 1, wejscie: rekord, powod: "Oczekiwano imienia i nazwiska oraz opcjonalnie adresu e-mail." });
          return;
        }
        const kolumnyNazwy = komorki.filter(komorka => komorka && !maile.includes(komorka));
        const jawneKolumnyNazwy = przygotowany.split(/[\t;]/).map(normalizujNazwe)
          .filter(komorka => komorka && !maile.includes(komorka)).length === 2 || kolumnyPrzecinka(normalizujNazwe(przygotowany)).length === 2;
        osoby.push({ nazwa, kolumnyNazwy, jawneKolumnyNazwy, kolejnoscKolumn, tozsamosc: kluczNazwy(nazwa), wejscie: rekord,
          wejscieZnormalizowane: komorki.join("\t"), email: maile[0]?.toLowerCase() ?? "", wiersz: indeks + 1 });
      });
    });
    if (osoby.length > 500) bledy.push({ wiersz: 0, powod: "Limit bezpieczeństwa: 500 osób." });
    return { osoby, bledy };
  }

  function odlegloscLevenshteina(pierwszy, drugi) {
    let poprzedni = Array.from({ length: drugi.length + 1 }, (_, indeks) => indeks);
    for (let indeks = 1; indeks <= pierwszy.length; indeks++) {
      const obecny = [indeks];
      for (let kolumna = 1; kolumna <= drugi.length; kolumna++) {
        obecny[kolumna] = Math.min(obecny[kolumna - 1] + 1, poprzedni[kolumna] + 1,
          poprzedni[kolumna - 1] + (pierwszy[indeks - 1] === drugi[kolumna - 1] ? 0 : 1));
      }
      poprzedni = obecny;
    }
    return poprzedni[drugi.length];
  }

  // Brak historycznego kodu: polskie znaki pozostają znaczące. Różnice trafiają do weryfikacji.
  function podobneNazwy(pierwsza, druga) {
    const pierwsze = tokenyNazwy(pierwsza);
    const drugie = tokenyNazwy(druga);
    if (pierwsze.length !== drugie.length) return false;
    const pozostale = [...drugie];
    const niedopasowane = pierwsze.filter(token => {
      const indeks = pozostale.indexOf(token);
      if (indeks < 0) return true;
      pozostale.splice(indeks, 1);
      return false;
    });
    // Tylko jeden zmieniony token, przynajmniej jeden identyczny, najwyżej dwie edycje.
    if (niedopasowane.length !== 1 || pierwsze.length < 2) return false;
    const odleglosc = odlegloscLevenshteina(niedopasowane[0], pozostale[0]);
    const dlugosc = Math.max(niedopasowane[0].length, pozostale[0].length);
    const janJanek = [niedopasowane[0], pozostale[0]].sort().join(" ") === "jan janek";
    return janJanek || (odleglosc > 0 && odleglosc <= 2 && odleglosc / dlugosc <= 0.25);
  }

  // Celowo krótki słownik: nieznane i wieloczłonowe nazwy wymagają decyzji użytkownika.
  const znaneImiona = new Set("jan anna piotr adam marek maria katarzyna agnieszka tomasz pawel paweł ewa joanna michal michał janek izabela arkadiusz sylwia".split(" "));
  function aktualizujNazwy(osoba) {
    if (typeof osoba.firstName === "string") osoba.firstName = normalizujNazwe(osoba.firstName);
    if (typeof osoba.lastName === "string") osoba.lastName = normalizujNazwe(osoba.lastName);
    osoba.nazwa = [osoba.firstName, osoba.lastName].join(" ").trim();
    osoba.tozsamosc = kluczNazwy(osoba.nazwa);
    osoba.orientacja = osoba.kolejnoscPotwierdzona ? (osoba.orientacja === "LAST_FIRST" ? "LAST_FIRST" : "FIRST_LAST") : "AMBIGUOUS";
    osoba.pewnosc = osoba.kolejnoscPotwierdzona ? "potwierdzona" : "niepewna";
    osoba.ostrzezenia = osoba.kolejnoscPotwierdzona ? [] : ["Sprawdź Imię/Nazwisko"];
    return osoba;
  }
  function rozwiazKolejnosc(osoba, kolejnosc = "auto") {
    if (kolejnosc === "auto" && osoba.kolejnoscKolumn && osoba.kolejnoscKolumn !== "auto") kolejnosc = osoba.kolejnoscKolumn;
    if (osoba.jawneKolumnyNazwy !== false && osoba.kolumnyNazwy?.length === 2 && osoba.kolumnyNazwy.some(czesc => czesc.includes(" "))) {
      const [pierwsza, druga] = osoba.kolumnyNazwy;
      return aktualizujNazwy({ ...osoba, firstName: kolejnosc === "nazwisko-imie" ? druga : pierwsza,
        lastName: kolejnosc === "nazwisko-imie" ? pierwsza : druga,
        orientacja: kolejnosc === "nazwisko-imie" ? "LAST_FIRST" : "FIRST_LAST", kolejnoscPotwierdzona: kolejnosc !== "auto", decyzja: "" });
    }
    const czesci = osoba.nazwa.split(" ");
    let pewna = kolejnosc !== "auto";
    let odwrotna = kolejnosc === "nazwisko-imie";
    if (!pewna && czesci.length === 2) {
      const pierwsze = znaneImiona.has(normalizujTekst(czesci[0]));
      const drugie = znaneImiona.has(normalizujTekst(czesci[1]));
      pewna = pierwsze !== drugie;
      odwrotna = drugie && !pierwsze;
    }
    return aktualizujNazwy({ ...osoba, firstName: odwrotna ? czesci.slice(1).join(" ") : czesci.slice(0, -1).join(" "),
      lastName: odwrotna ? czesci[0] : czesci.at(-1),
      orientacja: odwrotna ? "LAST_FIRST" : "FIRST_LAST", kolejnoscPotwierdzona: pewna, decyzja: "" });
  }

  function rozwiazListe(osoby, kolejnosc = "auto", listaCRM = []) {
    const rozwiazane = osoby.map(osoba => {
      if (kolejnosc !== "auto") return rozwiazKolejnosc(osoba, kolejnosc);
      if (osoba.kolejnoscKolumn && osoba.kolejnoscKolumn !== "auto") return rozwiazKolejnosc(osoba);
      const zgodne = listaCRM.filter(rekord => rekord.kolejnoscPotwierdzona && kluczNazwy(rekord.nazwa) === kluczNazwy(osoba.nazwa));
      const pola = new Set(zgodne.map(rekord => normalizujTekst(rekord.firstName) + "|" + normalizujTekst(rekord.lastName)));
      if (pola.size === 1) {
        const rekord = zgodne[0];
        return aktualizujNazwy({ ...osoba, firstName: rekord.firstName, lastName: rekord.lastName,
          orientacja: normalizujTekst(osoba.nazwa).startsWith(normalizujTekst(rekord.firstName) + " ") ? "FIRST_LAST" : "LAST_FIRST", kolejnoscPotwierdzona: true, decyzja: "" });
      }
      if (pola.size > 1) return aktualizujNazwy({ ...rozwiazKolejnosc(osoba), kolejnoscPotwierdzona: false });
      return rozwiazKolejnosc(osoba);
    });
    const glosy = new Map();
    rozwiazane.filter(osoba => osoba.kolejnoscPotwierdzona).forEach(osoba => glosy.set(osoba.tozsamosc, osoba.orientacja));
    const pierwsze = [...glosy.values()].filter(orientacja => orientacja === "FIRST_LAST").length;
    const odwrotne = glosy.size - pierwsze;
    const wiekszosc = Math.max(pierwsze, odwrotne);
    if (kolejnosc === "auto" && wiekszosc >= 2 && wiekszosc / osoby.length >= 0.75) {
      return rozwiazane.map(osoba => !osoba.kolejnoscPotwierdzona &&
        !listaCRM.some(rekord => kluczNazwy(rekord.nazwa) === osoba.tozsamosc)
        ? rozwiazKolejnosc(osoba, pierwsze > odwrotne ? "imie-nazwisko" : "nazwisko-imie") : osoba);
    }
    return rozwiazane;
  }

  const poprzednieZamiany = new WeakMap();
  function zamienImieNazwisko(osoba) {
    const poprzednia = poprzednieZamiany.get(osoba);
    if (poprzednia && poprzednia.po === JSON.stringify(osoba)) {
      Object.assign(osoba, poprzednia.przed);
      osoba.decyzja = "";
      poprzednieZamiany.delete(osoba);
      return osoba;
    }
    const przed = { ...osoba };
    [osoba.firstName, osoba.lastName] = [osoba.lastName, osoba.firstName];
    osoba.kolejnoscPotwierdzona = true;
    osoba.orientacja = osoba.orientacja === "LAST_FIRST" ? "FIRST_LAST" : "LAST_FIRST";
    osoba.decyzja = "";
    aktualizujNazwy(osoba);
    poprzednieZamiany.set(osoba, { przed, po: JSON.stringify(osoba) });
    return osoba;
  }

  function ocenImport(osoby, listaCRM) {
    const widziane = new Set();
    return osoby.map(osoba => {
      aktualizujNazwy(osoba);
      const klucz = osoba.tozsamosc;
      const duplikat = widziane.has(klucz);
      widziane.add(klucz);
      const kandydaci = listaCRM.filter(rekord => podobneNazwy(osoba.nazwa, rekord.nazwa)).map(rekord => rekord.nazwa);
      let stan = "gotowy";
      const poprawnaNazwa = nazwa => /^\p{L}+(?:[-’']\p{L}+)*(?: \p{L}+(?:[-’']\p{L}+)*)*$/u.test(nazwa);
      if (!poprawnaNazwa(osoba.firstName || "") || !poprawnaNazwa(osoba.lastName || "") ||
          (osoba.email && !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(osoba.email))) stan = "bledny";
      else if (duplikat) stan = "duplikat";
      else if (listaCRM.some(rekord => kluczNazwy(rekord.nazwa) === klucz) || osoba.decyzja === "ta-sama") stan = "istnieje";
      else if (osoba.decyzja === "pomin") stan = "pomin";
      else if (!osoba.kolejnoscPotwierdzona) stan = "kolejnosc";
      else if (kandydaci.length && osoba.decyzja !== "nowa") stan = "mozliwy";
      return { osoba, stan, kandydaci };
    });
  }

  function porownajUczestnikow(listaCRM, listaFaktyczna) {
    const wynikiCRM = listaCRM.map(osoba => ({ osoba, stan: "brak", kandydaci: [] }));
    const wynikiListy = listaFaktyczna.map(osoba => ({ osoba, stan: "nowy", kandydaci: [] }));
    const klucze = new Set([...listaCRM, ...listaFaktyczna].map(osoba => kluczNazwy(osoba.nazwa)));
    for (const klucz of klucze) {
      const rekordyCRM = wynikiCRM.filter(wynik => kluczNazwy(wynik.osoba.nazwa) === klucz);
      const rekordyListy = wynikiListy.filter(wynik => kluczNazwy(wynik.osoba.nazwa) === klucz);
      if (rekordyCRM.length === 1 && rekordyListy.length === 1) {
        rekordyCRM[0].stan = rekordyListy[0].stan = "zgodny";
      } else if (rekordyCRM.length > 1 || rekordyListy.length > 1) {
        // Duplikaty nazw nie potwierdzają tożsamości ani liczby rzeczywistych osób.
        [...rekordyCRM, ...rekordyListy].forEach(wynik => {
          wynik.stan = "weryfikacja";
          wynik.powod = "Duplikat nazwy — sprawdź tożsamość i liczbę osób.";
        });
      }
    }
    // Budujemy wszystkie kandydatury przed oznaczaniem, aby kolejność nie rozstrzygała remisów.
    const kandydatury = [];
    wynikiCRM.filter(wynik => wynik.stan === "brak").forEach(wynikCRM => {
      wynikiListy.filter(wynik => wynik.stan === "nowy").forEach(wynikListy => {
        if (podobneNazwy(wynikCRM.osoba.nazwa, wynikListy.osoba.nazwa)) {
          kandydatury.push([wynikCRM, wynikListy]);
        }
      });
    });
    kandydatury.forEach(([wynikCRM, wynikListy]) => {
      wynikCRM.stan = wynikListy.stan = "weryfikacja";
      wynikCRM.kandydaci.push(wynikListy.osoba.nazwa);
      wynikListy.kandydaci.push(wynikCRM.osoba.nazwa);
      wynikCRM.powod = wynikListy.powod = "Podobna nazwa — tożsamość wymaga sprawdzenia.";
    });
    const policz = stan => wynikiCRM.filter(wynik => wynik.stan === stan).length;
    return {
      wynikiCRM, wynikiListy,
      podsumowanie: {
        crm: listaCRM.length, faktyczna: listaFaktyczna.length,
        zgodne: policz("zgodny"), weryfikacja: policz("weryfikacja"), brak: policz("brak"),
        nowe: wynikiListy.filter(wynik => wynik.stan === "nowy").length,
        weryfikacjaListy: wynikiListy.filter(wynik => wynik.stan === "weryfikacja").length
      }
    };
  }

  function domyslneUczestnika(ustawienia = {}, wariant = "normalny") {
    const domyslne = { rola: "pracownik", telefon: "111111111", telefon2: "111111111", email: "test@test.pl", ...ustawienia };
    return wariant === "pusty-uczestnik" ? { ...domyslne, firstName: "______________________________________________", lastName: " ", kierownik: false, zrodlo: wariant } : domyslne;
  }

  function rodzajUczestnika(imie, nazwisko) {
    if (imie === "______________________________________________" && nazwisko === " ") return "pusty-uczestnik";
    return imie === "" && nazwisko === "" ? "pusty-formularz" : "normalny";
  }

  const funkcje = { domyslneUczestnika, rodzajUczestnika, normalizujTekst, normalizujNazwe, kluczNazwy, parsujListe, aktualizujNazwy, rozwiazListe, rozwiazKolejnosc, zamienImieNazwisko, ocenImport, odlegloscLevenshteina, podobneNazwy, porownajUczestnikow };
  globalThis.AsystentCRM = { ...globalThis.AsystentCRM, ...funkcje };
  if (typeof module !== "undefined") module.exports = funkcje;
})();
