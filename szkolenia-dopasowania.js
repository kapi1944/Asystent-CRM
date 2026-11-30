(() => {
  "use strict";
  // Czyste dopasowania dla importu szkoleń z tabelki. Moduł nie zna selektorów ani
  // adresów CRM: kandydatów dostarcza wyłącznie potwierdzony adapter źródła
  // (AsystentCRM.zrodloDopasowan). Bez adaptera wynik ma status "bez-zrodla".
  const usunDiakrytyki = tekst => tekst.normalize("NFD").replace(/\p{M}/gu, "").replace(/ł/g, "l").replace(/Ł/g, "L");
  const klucz = tekst => usunDiakrytyki(String(tekst ?? "")).toLocaleLowerCase("pl")
    .replace(/[„”"'’.,;:()]/g, " ").replace(/\s+/g, " ").trim();
  const normalizujNip = wartosc => String(wartosc ?? "").replace(/\D/g, "");

  // Wyłącznie jednoznaczne skróty. Skrót pasujący do kilku miejscowości nie trafia do słownika.
  const skrotyMiast = new Map([
    ["gorzow wlkp", "Gorzów Wielkopolski"], ["gorzow wielkopolski", "Gorzów Wielkopolski"],
    ["ostrow wlkp", "Ostrów Wielkopolski"], ["zielona g", "Zielona Góra"], ["jelenia g", "Jelenia Góra"],
    ["bielsko-b", "Bielsko-Biała"], ["bielsko b", "Bielsko-Biała"], ["nowy s", "Nowy Sącz"]
  ]);
  // Nazwy bez przyrostka, które oznaczają kilka różnych miejscowości.
  const niejednoznaczneMiasta = new Map([
    ["gorzow", ["Gorzów Wielkopolski", "Gorzów Śląski"]]
  ]);

  function rozpoznajMiasto(wartosc) {
    const oryginal = String(wartosc ?? "").trim();
    const k = klucz(oryginal);
    if (niejednoznaczneMiasta.has(k)) return { status: "niejednoznaczne", oryginal, wartosc: oryginal, opcje: niejednoznaczneMiasta.get(k) };
    const slownik = skrotyMiast.get(k);
    if (slownik) return { status: slownik === oryginal ? "dokladne" : "skrot", oryginal, wartosc: slownik, opcje: [] };
    return { status: "bez-zmian", oryginal, wartosc: oryginal, opcje: [] };
  }

  // Wyłącznie nazwisko: usuwa kwoty/liczby i oznaczenia SEMPER, IIST, SD (wielkość liter bez znaczenia).
  function wyodrebnijNazwisko(wartosc) {
    return String(wartosc ?? "").trim().split(/\s+/)
      .filter(czesc => !/^(?:\d+(?:[.,]\d+)?|semper|iist|sd)$/i.test(czesc)).join(" ");
  }

  const wynik = (status, kandydaci = []) => ({ status, kandydaci, wybor: null });

  function podobne(a, b) {
    if (!a || !b) return false;
    if (a.includes(b) || b.includes(a)) return true;
    const slowa = new Set(a.split(" ").filter(s => s.length > 3));
    const wspolne = b.split(" ").filter(s => slowa.has(s)).length;
    return slowa.size > 0 && wspolne / Math.max(slowa.size, b.split(" ").filter(s => s.length > 3).length || 1) >= 0.6;
  }

  // jedno -> propozycja do potwierdzenia; wiele -> lista; podobne -> wymagany wybór; brak -> propozycja utworzenia.
  function dopasujTytul(tytul, kandydaci) {
    if (!Array.isArray(kandydaci)) return wynik("bez-zrodla");
    const szukany = klucz(tytul);
    const dokladne = kandydaci.filter(k => klucz(k.nazwa) === szukany);
    if (dokladne.length === 1) return wynik("jedno", dokladne);
    if (dokladne.length > 1) return wynik("wiele", dokladne);
    const zblizone = kandydaci.filter(k => podobne(szukany, klucz(k.nazwa)));
    return zblizone.length ? wynik("podobne", zblizone) : wynik("brak");
  }

  // Klienci o identycznej nazwie to osobne rekordy (różny NIP) — nigdy nie wybieramy pierwszego.
  function dopasujKlienta(nazwa, kandydaci) {
    if (!Array.isArray(kandydaci)) return wynik("bez-zrodla");
    const szukany = klucz(nazwa);
    const dokladne = kandydaci.filter(kandydat => klucz(kandydat.nazwa) === szukany);
    const pozostali = kandydaci.filter(kandydat => klucz(kandydat.nazwa) !== szukany);
    if (dokladne.length) return wynik(dokladne.length === 1 ? "jedno" : "wiele", [...dokladne, ...pozostali]);
    const zblizone = pozostali.filter(kandydat => podobne(szukany, klucz(kandydat.nazwa)));
    return wynik(zblizone.length ? "podobne" : "brak", kandydaci);
  }

  function opisKlienta(kandydat) {
    return { nazwa: String(kandydat.nazwa ?? ""), nip: normalizujNip(kandydat.nip), dodatkowe: [kandydat.miejscowosc].filter(Boolean).join(", ") };
  }

  // Trener: porównanie wyłącznie z nazwiskiem (ostatni człon nazwy w CRM lub cały zapis).
  function dopasujTrenera(nazwisko, kandydaci) {
    if (!Array.isArray(kandydaci)) return wynik("bez-zrodla");
    const szukany = klucz(nazwisko);
    if (!szukany) return wynik("brak");
    const nazwiskoKandydata = kandydat => {
      if (kandydat.nazwisko) return klucz(kandydat.nazwisko);
      return klucz(kandydat.nazwa).split(" ").slice(-szukany.split(" ").length).join(" ");
    };
    const zgodne = kandydaci.filter(kandydat => nazwiskoKandydata(kandydat) === szukany);
    if (zgodne.length) return wynik(zgodne.length === 1 ? "jedno" : "wiele", zgodne);
    const zblizone = kandydaci.filter(kandydat => podobne(szukany, nazwiskoKandydata(kandydat)));
    return zblizone.length ? wynik("podobne", zblizone) : wynik("brak");
  }

  // Wybór użytkownika musi wskazywać jednego kandydata z listy; nic nie jest wybierane automatycznie.
  function wybierz(dopasowanie, indeks) {
    if (!Number.isInteger(indeks) || indeks < 0 || indeks >= dopasowanie.kandydaci.length) return { ...dopasowanie, wybor: null };
    return { ...dopasowanie, wybor: dopasowanie.kandydaci[indeks] };
  }

  const funkcje = { klucz, normalizujNip, rozpoznajMiasto, wyodrebnijNazwisko, dopasujTytul, dopasujKlienta, opisKlienta, dopasujTrenera, wybierz };
  globalThis.AsystentCRM = Object.assign(globalThis.AsystentCRM ?? {}, { dopasowaniaSzkolen: funkcje });
  if (typeof module !== "undefined") module.exports = funkcje;
})();
