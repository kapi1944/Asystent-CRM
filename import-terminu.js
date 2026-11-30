(() => {
  "use strict";
  const asystent = globalThis.AsystentCRM;
  const dokument = crypto.randomUUID();
  const adresWyszukiwarki = "/cmr/wavepanel/szko.php";
  const maksymalnyCzasOdpowiedzi = 8000;

  function polacz() {
    let operacja, kolejka = Promise.resolve();

    function wyslij(typ, przygotuj) {
      const zadanie = kolejka.then(async () => {
        const dane = przygotuj?.(operacja?.dane);
        const odpowiedz = await chrome.runtime.sendMessage({
          kanal: "asystent-import-terminu", typ, id: operacja?.id, wersja: operacja?.wersja, dane
        });
        if (!odpowiedz || odpowiedz.blad) throw new Error(odpowiedz?.blad || "Brak odpowiedzi pamięci importu.");
        operacja = odpowiedz.operacja;
        return operacja;
      });
      kolejka = zadanie.catch(() => {});
      return zadanie;
    }

    return {
      get operacja() { return operacja; },
      odczytaj: () => wyslij("odczytaj"),
      rozpocznij: dane => wyslij("rozpocznij", () => dane),
      zapisz: zmiana => wyslij("aktualizuj", dane => ({ ...dane, ...zmiana })),
      anuluj: () => wyslij("anuluj")
    };
  }

  function zrodlo() {
    return asystent.zrodloDopasowan ?? {};
  }

  async function wywolaj(nazwa, argument) {
    const adapter = zrodlo();
    if (typeof adapter[nazwa] !== "function") return undefined;
    const anulowanie = new AbortController();
    let zegar;
    try {
      const wynik = await Promise.race([
        Promise.resolve().then(() => adapter[nazwa](argument, anulowanie.signal)),
        new Promise((_, odrzuc) => {
          zegar = setTimeout(() => {
            odrzuc(new Error("CRM nie odpowiedział w wyznaczonym czasie."));
            anulowanie.abort();
          }, maksymalnyCzasOdpowiedzi);
        })
      ]);
      return wynik;
    } finally { clearTimeout(zegar); }
  }

  async function szukaj(nazwa, fraza) {
    const rekordy = typeof zrodlo()[nazwa] === "function" ? await wywolaj(nazwa, fraza) :
      nazwa === "trenerzy" ? globalThis.AsystentFormularzTerminu?.odczytajTrenerow() : undefined;
    if (rekordy === undefined) return undefined;
    if (!Array.isArray(rekordy)) throw new Error("CRM nie udostępnił poprawnej listy rekordów.");
    const identyfikatory = new Set();
    return rekordy.map(rekord => {
      const identyfikator = String(rekord?.identyfikator ?? "").trim();
      const nazwa = String(rekord?.nazwa ?? "").trim();
      if (!identyfikator || !nazwa || identyfikatory.has(identyfikator)) {
        throw new Error("CRM zwrócił rekord bez jednoznacznego identyfikatora.");
      }
      identyfikatory.add(identyfikator);
      return { identyfikator, nazwa, nazwisko: rekord.nazwisko, nip: rekord.nip, miejscowosc: rekord.miejscowosc };
    });
  }

  function przejdzDoWyszukiwarki() {
    if (location.pathname !== adresWyszukiwarki || new URLSearchParams(location.search).has("show")) {
      location.assign(adresWyszukiwarki);
      return true;
    }
    return false;
  }

  function potwierdzonyOdnosnik(odnosnik, sciezka) {
    if (!(odnosnik instanceof HTMLAnchorElement) || !odnosnik.isConnected || !odnosnik.hasAttribute("href") ||
        odnosnik.hasAttribute("download") || (odnosnik.target && odnosnik.target !== "_self")) return null;
    const adres = new URL(odnosnik.href);
    if (adres.origin !== location.origin || adres.username || adres.password ||
        !adres.pathname.startsWith("/cmr/wavepanel/") || (sciezka && adres.pathname !== sciezka)) return null;
    return adres.href;
  }

  function znajdzAdresTerminu(tytul) {
    return potwierdzonyOdnosnik(zrodlo().odnosnikTerminu?.(tytul), "/cmr/wavepanel/szko_term_adm.php");
  }

  function znajdzAdresNowegoTytulu() {
    const cele = asystent.znajdzNawigacje();
    const odnosnik = cele.find(cel => cel.etykieta === "Dodaj nowe szkolenie")?.odnosnik;
    return potwierdzonyOdnosnik(odnosnik);
  }

  async function sprawdzDuplikaty(dane) {
    const terminy = await wywolaj("terminy", dane);
    if (terminy === undefined) return undefined;
    const identyfikator = wartosc => String(wartosc ?? "").trim();
    if (!Array.isArray(terminy) || terminy.some(termin => !termin || !identyfikator(termin.identyfikator) ||
        !identyfikator(termin.identyfikatorSzkolenia) || !/^\d{4}-\d{2}-\d{2}$/.test(termin.data))) {
      throw new Error("Lista terminów nie zawiera danych potrzebnych do kontroli duplikatów.");
    }
    const numerGrupy = wartosc => {
      const dopasowanie = /^(?:grupa )?(\d+)\s*(?:\/|z)\s*\d+$/.exec(asystent.dopasowaniaSzkolen.klucz(wartosc));
      return dopasowanie ? Number(dopasowanie[1]) : null;
    };
    const grupa = numerGrupy(dane.grupa);
    return terminy.filter(termin => {
      const grupaCrm = numerGrupy(termin.grupa);
      const klientCrm = identyfikator(termin.identyfikatorKlienta);
      return identyfikator(termin.identyfikatorSzkolenia) === dane.identyfikatorSzkolenia && termin.data === dane.data &&
        (!klientCrm || klientCrm === dane.identyfikatorKlienta) && (!grupa || !grupaCrm || grupa === grupaCrm);
    }).map(termin => ({
      identyfikator: identyfikator(termin.identyfikator), data: termin.data, grupa: termin.grupa,
      powod: ["to samo szkolenie", "ta sama data", termin.identyfikatorKlienta ? "ten sam klient" : "klient nieustalony",
        termin.grupa ? "grupa " + termin.grupa : "grupa nieustalona"].join(", ")
    }));
  }

  async function sprawdzWynik(zapis) {
    const wynik = await wywolaj("wynikZapisu", zapis);
    if (wynik?.status === "zapisano" && wynik.identyfikator &&
        String(wynik.identyfikatorSzkolenia) === zapis.identyfikatorSzkolenia &&
        String(wynik.identyfikatorKlienta) === zapis.identyfikatorKlienta &&
        String(wynik.identyfikatorTrenera) === zapis.identyfikatorTrenera &&
        wynik.data === zapis.data && wynik.dataDo === zapis.dataDo &&
        asystent.dopasowaniaSzkolen.klucz(wynik.grupa) === asystent.dopasowaniaSzkolen.klucz(zapis.grupa)) {
      return { status: "zapisano", identyfikator: String(wynik.identyfikator) };
    }
    if (wynik?.status === "odrzucono" || wynik?.status === "interwencja") return { status: wynik.status };
    return { status: "niepotwierdzony" };
  }

  asystent.importTerminu = { polacz, szukaj, przejdzDoWyszukiwarki, znajdzAdresTerminu, znajdzAdresNowegoTytulu,
    sprawdzDuplikaty, sprawdzWynik, dokument };
})();
