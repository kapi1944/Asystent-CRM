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

  function typKolumnyListy(tekst) {
    const nazwa = normalizujTekst(tekst).replace(/[.:]/g, "");
    if (/^(lp|nr|numer|no|#)$/.test(nazwa)) return "lp";
    if (/^(imię|imie|imiona|first name)$/.test(nazwa)) return "imie";
    if (/^(nazwisko|last name|surname)$/.test(nazwa)) return "nazwisko";
    if (/^(imię|imie)\s*(i|\/|&)\s*nazwisko$/.test(nazwa)) return "pelna-imie";
    if (/^nazwisko\s*(i|\/|&)\s*(imię|imie)$/.test(nazwa)) return "pelna-nazwisko";
    const typy = { "e-mail": "email", email: "email", mail: "email", stanowisko: "rola", rola: "rola", stan: "rola",
      telefon: "telefon", "telefon 1": "telefon", "telefon 2": "telefon2" };
    return Object.hasOwn(typy, nazwa) ? typy[nazwa] : "inne";
  }

  // Czytamy wyłącznie tekst odłączonego dokumentu; żaden element schowka nie trafia do interfejsu.
  function odczytajTabeleSchowka(html) {
    if (!html || typeof DOMParser === "undefined" || !/<table[\s>]/i.test(html)) return null;
    let dokument;
    try { dokument = new DOMParser().parseFromString(html, "text/html"); }
    catch { return null; }
    dokument.querySelectorAll("script,style,template,noscript,iframe,object,embed").forEach(element => element.remove());
    const tabele = dokument.querySelectorAll("table");
    if (tabele.length !== 1) return null;
    const tabela = tabele[0];
    if (tabela.querySelector('[rowspan]:not([rowspan="1"]),[colspan]:not([colspan="1"])')) return null;
    const odczytajTekst = wezel => wezel.nodeType === 3 ? wezel.textContent : wezel.nodeName === "BR" ? "\n" :
      (/^(P|DIV|LI)$/.test(wezel.nodeName) ? "\n" : "") + [...wezel.childNodes].map(odczytajTekst).join("") + (/^(P|DIV|LI)$/.test(wezel.nodeName) ? "\n" : "");
    const wiersze = [...tabela.rows].map((wiersz, indeks) => {
      const surowe = [...wiersz.cells].map(odczytajTekst);
      const komorki = surowe.map(tekst => tekst.replace(/\s+/g, " ").trim());
      return { wejscie: komorki.join("\t"), komorki, wiersz: indeks + 1,
        niepewneKomorki: surowe.some(tekst => tekst.split("\n").filter(fragment => fragment.trim()).length > 1), surowe: surowe.join("\t") };
    });
    // Tekst poza tabelą może zawierać innych uczestników; nie odrzucamy go po cichu.
    tabela.remove();
    if (dokument.body.textContent.trim() || !wiersze.length) return null;
    return wiersze;
  }

  function odczytajRozdzielaneWiersze(tekst, separator) {
    const wiersze = [];
    let komorki = [], komorka = "", cytowana = false, zamknieta = false, bladCytowania = false, poczatek = 0, numer = 1, numerPoczatku = 1;
    for (let indeks = 0; indeks <= tekst.length; indeks++) {
      const znak = tekst[indeks];
      if (znak === '"' && (cytowana || !komorka)) {
        if (cytowana && tekst[indeks + 1] === '"') { komorka += '"'; indeks++; }
        else { cytowana = !cytowana; zamknieta = !cytowana; }
      } else if (znak === separator && !cytowana) { komorki.push(komorka); komorka = ""; zamknieta = false; }
      else if (indeks === tekst.length || (znak === "\n" && !cytowana)) {
        komorki.push(komorka);
        wiersze.push({ wejscie: tekst.slice(poczatek, indeks), komorki, wiersz: numerPoczatku, niezamknietyCudzyslow: cytowana || bladCytowania });
        komorki = []; komorka = ""; zamknieta = false; bladCytowania = false; poczatek = indeks + 1; numerPoczatku = numer + 1;
      } else { if (zamknieta && !/\s/.test(znak)) bladCytowania = true; komorka += znak; }
      if (znak === "\n") numer++;
    }
    return wiersze;
  }

  // Zapis „Imię Nazwisko - e-mail” (lub odwrotnie): spacja-myślnik-spacja przed adresem e-mail
  // oddziela osobę od e-maila. Dotyczy wyłącznie całych wierszy zakończonych/zaczynających się od e-maila,
  // dlatego łącznik w nazwisku (np. „Markowska-Komurek”) pozostaje nietknięty.
  function rozdzielSeparatorEmail(wiersz) {
    const adres = "[^\\s@,;]+@[^\\s@,;]+\\.[^\\s@,;]+";
    const nazwaPrzedEmail = new RegExp(`^(.*?\\S)\\s+[-‐‑–—]\\s+(${adres})\\s*$`);
    const emailPrzedNazwa = new RegExp(`^\\s*(${adres})\\s+[-‐‑–—]\\s+(\\S.*?)\\s*$`);
    if (nazwaPrzedEmail.test(wiersz)) return wiersz.replace(nazwaPrzedEmail, "$1\t$2");
    if (emailPrzedNazwa.test(wiersz)) return wiersz.replace(emailPrzedNazwa, "$1\t$2");
    return wiersz;
  }

  function odtworzStruktureListy(tekst, html = "") {
    const oryginal = String(tekst ?? "") || html;
    const przygotowany = oryginal.normalize("NFC").replace(/\r\n?/g, "\n").replace(/[\u00a0\u202f\u2007]/g, " ").replace(/^\uFEFF/, "");
    let wiersze = odczytajTabeleSchowka(html);
    if (wiersze && String(tekst ?? "").trim()) {
      const slowaNaglowkow = new Set("lp nr numer no imię imie imiona nazwisko i first last name surname e mail email".split(" "));
      const podpis = wartosc => {
        const slowa = normalizujTekst(normalizujLaczniki(wartosc)).match(/\p{L}+(?:[-’']\p{L}+)*|\d{4,}/gu) || [];
        const liczbySlow = new Map();
        slowa.filter(slowo => !slowaNaglowkow.has(slowo)).forEach(slowo => liczbySlow.set(slowo, (liczbySlow.get(slowo) || 0) + 1));
        return liczbySlow;
      };
      const podpisTekstu = podpis(String(tekst));
      const podpisTabeli = podpis(wiersze.map(wiersz => wiersz.wejscie).join("\n"));
      if (podpisTekstu.size !== podpisTabeli.size || [...podpisTekstu].some(([slowo, liczba]) => podpisTabeli.get(slowo) !== liczba)) wiersze = null;
    }
    const separator = przygotowany.includes("\t") ? "\t" : przygotowany.includes(";") ? ";" : przygotowany.includes("|") ? "|" :
      przygotowany.includes(",") ? "," : null;
    const zrodlo = wiersze ? "tabela HTML" : separator === "\t" ? "TSV" : [";", ","].includes(separator) ? "tekst / CSV" : "tekst";
    if (!wiersze) {
      wiersze = separator ? odczytajRozdzielaneWiersze(przygotowany, separator) : przygotowany.split("\n").map((wejscie, indeks) => ({ wejscie, wiersz: indeks + 1 }));
      // Oryginał zachowuje również nietypowe odstępy i zakończenia wierszy.
      const surowe = oryginal.split(/\r\n?|\n/);
      wiersze.forEach(wiersz => { wiersz.surowe = surowe.slice(wiersz.wiersz - 1, wiersz.wiersz + (wiersz.wejscie.match(/\n/g)?.length || 0)).join("\n"); });
    }
    return { wiersze, zrodlo, ostrzezenia: html && /<table[\s>]/i.test(html) && zrodlo !== "tabela HTML" ? ["Niepewna struktura HTML — użyto tekstu. Sprawdź granice rekordów."] : [] };
  }

  function parsujListe(tekst, html = "") {
    const osoby = [];
    const bledy = [];
    const struktura = odtworzStruktureListy(tekst, html);
    const normalizacja = { zrodlo: struktura.zrodlo, usunieteNumery: 0, pusteWiersze: 0, naglowki: 0, ostrzezenia: struktura.ostrzezenia };
    const bezNumeracji = rekord => rekord.replace(/^\s*(?:(?:\(\d+\)|\[\d+\]|\d+\s*[.)\]:–-]?)\s*|[•●▪◦*–-]\s+)(?=\p{L})/u, "");
    const samNumer = tekst => /^\s*(?:\(?\d+[.)]?|\[\d+\])\s*$/.test(tekst);
    let kolejnoscNaglowka = "auto";
    let mapowanieNaglowka = null;
    struktura.wiersze.forEach((opis, indeks) => {
      let kolejnoscKolumn = kolejnoscNaglowka;
      let mapowanie = mapowanieNaglowka;
      const wiersz = rozdzielSeparatorEmail(opis.wejscie);
      const numerWiersza = opis.wiersz;
      if (!wiersz.trim()) { normalizacja.pusteWiersze++; return; }
      if (opis.niezamknietyCudzyslow) { bledy.push({ wiersz: numerWiersza, wejscie: opis.surowe ?? wiersz, powod: "Nieprawidłowy cudzysłów CSV — sprawdź granice rekordów." }); return; }
      const komorkiZrodla = (opis.komorki || wiersz.trim().split(/\t| {2,}|\s*\|\s*/)).map(komorka => komorka.trim());
      if (komorkiZrodla.length === 1 && /^lp\.?\s+(?:nazwisko|imię|imie)/i.test(komorkiZrodla[0])) komorkiZrodla[0] = komorkiZrodla[0].replace(/^lp\.?\s+/i, "");
      const typy = komorkiZrodla.map(typKolumnyListy);
      if (typy.some(typ => typ.startsWith("pelna-")) || (typy.includes("imie") && typy.includes("nazwisko"))) {
        mapowanieNaglowka = typy;
        const pierwsza = typy.find(typ => ["imie", "nazwisko", "pelna-imie", "pelna-nazwisko"].includes(typ));
        kolejnoscNaglowka = ["imie", "pelna-imie"].includes(pierwsza) ? "imie-nazwisko" : "nazwisko-imie";
        normalizacja.naglowki++;
        return;
      }
      const etykiety = komorkiZrodla.map(komorka => komorka.match(/^([^:]+):\s*(.*)$/));
      const typyEtykiet = etykiety.map(etykieta => etykieta ? typKolumnyListy(etykieta[1]) : "inne");
      if (etykiety.every(Boolean) && (typyEtykiet.some(typ => typ.startsWith("pelna-")) || (typyEtykiet.includes("imie") && typyEtykiet.includes("nazwisko")))) {
        mapowanie = typyEtykiet;
        komorkiZrodla.splice(0, komorkiZrodla.length, ...etykiety.map(etykieta => etykieta[2]));
        const pierwsza = mapowanie.find(typ => ["imie", "nazwisko", "pelna-imie", "pelna-nazwisko"].includes(typ));
        kolejnoscKolumn = ["imie", "pelna-imie"].includes(pierwsza) ? "imie-nazwisko" : "nazwisko-imie";
      }
      if (typy.length === 1 && typy[0] === "lp") { normalizacja.naglowki++; return; }
      if (samNumer(wiersz)) {
        const nastepny = struktura.wiersze.slice(indeks + 1).find(wpis => wpis.wejscie.trim());
        if (nastepny && !samNumer(nastepny.wejscie) && /\p{L}/u.test(nastepny.wejscie)) { normalizacja.usunieteNumery++; return; }
      }
      let rekordy = [wiersz];
      // Jawna struktura tabeli i cytowane pola mają pierwszeństwo przed listą osób.
      if (!mapowanie && struktura.zrodlo !== "tabela HTML" && !/[\t|\"]/.test(wiersz) && /[,;]/.test(wiersz)) {
        const wygladaJakOsoba = fragment => {
          const nazwa = normalizujNazwe(bezNumeracji(fragment)).replace(/[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+/g, "").trim();
          return /^\p{L}+(?:[-’']\p{L}+)*(?:\s+\p{L}+(?:[-’']\p{L}+)*)+$/u.test(nazwa);
        };
        const wygladaJakOsobaLubKolumny = fragment => wygladaJakOsoba(fragment) || kolumnyPrzecinka(fragment).length === 2;
        const grupy = wiersz.split(";").map(fragment => fragment.trim()).filter(Boolean);
        let niepewnyPodzial = false;
        const wydzielone = grupy.flatMap(grupa => {
          const fragmenty = grupa.split(",").map(fragment => fragment.trim()).filter(Boolean);
          if (fragmenty.length < 2) return fragmenty;
          const osobyGrupy = [];
          for (let pozycja = 0; pozycja < fragmenty.length; pozycja++) {
            const fragment = fragmenty[pozycja];
            if (wygladaJakOsoba(fragment)) { osobyGrupy.push(fragment); continue; }
            const para = fragment + ", " + (fragmenty[pozycja + 1] || "");
            const kolumny = kolumnyPrzecinka(para);
            if (kolumny.length === 2 && rozwiazKolejnosc({ nazwa: kolumny.join(" "), kolumnyNazwy: kolumny }).kolejnoscPotwierdzona) {
              osobyGrupy.push(para); pozycja++; continue;
            }
            niepewnyPodzial = true;
          }
          return osobyGrupy;
        });
        if (!niepewnyPodzial && wydzielone.length > 1 && wydzielone.every(wygladaJakOsobaLubKolumny)) rekordy = wydzielone;
        else if (wydzielone.some(wygladaJakOsoba) && (niepewnyPodzial || grupy.length > 1)) {
          // Jedna nazwa z e-mailem w osobnej kolumnie pozostaje istniejącym formatem.
          const pola = (opis.komorki || []).filter(pole => pole.trim());
          const nazwy = pola.filter(pole => !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(pole.trim()));
          const kolumnyImion = nazwy.some((pole, indeks) => pole.trim().split(/\s+/).every(znaneImie) &&
            nazwy.every((inna, pozycja) => pozycja === indeks || !inna.trim().split(/\s+/).some(znaneImie)));
          const kolumnyOsoby = pola.length <= 3 && nazwy.length <= 2 && nazwy.length > 0 &&
            (nazwy.length === 1 || kolumnyImion) && !nazwy.some(pole => /[,;]/.test(pole));
          if (!kolumnyOsoby) {
            bledy.push({ wiersz: numerWiersza, wejscie: opis.surowe ?? wiersz, powod: "Niejednoznaczne separatory — sprawdź granice osób i zapisz każdą osobę w osobnym wierszu." });
            return;
          }
        }
      }
      rekordy.filter(rekord => rekord.replace(/[\s,;]+/g, "")).forEach(rekord => {
        let dane = rekord;
        let dodatkowe = opis.niepewneKomorki || opis.komorki?.some(komorka => komorka.includes("\n")) ? ["Wielowierszowa komórka — sprawdź granice osób."] : [];
        const polaDodatkowe = {};
        let kolumnyMapowane = null;
        if (mapowanie) {
          if (komorkiZrodla.length === mapowanie.length - 1 && mapowanie.includes("lp")) komorkiZrodla.splice(mapowanie.indexOf("lp"), 0, "");
          if (komorkiZrodla.length !== mapowanie.length || mapowanie.filter(typ => typ === "imie" || typ === "nazwisko" || typ.startsWith("pelna-")).length !== (mapowanie.some(typ => typ.startsWith("pelna-")) ? 1 : 2)) {
            bledy.push({ wiersz: numerWiersza, wejscie: opis.surowe ?? rekord, powod: "Liczba lub znaczenie kolumn nie zgadza się z nagłówkiem. Sprawdź rekord." }); return;
          }
          kolumnyMapowane = komorkiZrodla.filter((komorka, indeks) => ["imie", "nazwisko", "pelna-imie", "pelna-nazwisko"].includes(mapowanie[indeks])).map(komorka => {
            const oczyszczona = bezNumeracji(komorka);
            if (oczyszczona !== komorka && /^\s*[\d([]/.test(komorka)) normalizacja.usunieteNumery++;
            return oczyszczona;
          });
          komorkiZrodla.forEach((komorka, indeks) => {
            const typ = mapowanie[indeks];
            if (typ === "lp" && samNumer(komorka)) normalizacja.usunieteNumery++;
            else if (["email", "rola", "telefon", "telefon2"].includes(typ) && !Object.hasOwn(polaDodatkowe, typ)) polaDodatkowe[typ] = komorka;
            else if (komorka && !["imie", "nazwisko", "pelna-imie", "pelna-nazwisko"].includes(typ)) dodatkowe.push(komorka);
          });
          if (polaDodatkowe.email && !/^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(polaDodatkowe.email)) {
            bledy.push({ wiersz: numerWiersza, wejscie: opis.surowe ?? rekord, powod: "Nieprawidłowy adres e-mail w kolumnie — popraw rekord." }); return;
          }
          dane = [...kolumnyMapowane, polaDodatkowe.email || ""].join("\t");
        } else {
          let komorki = rekordy.length === 1 ? opis.komorki?.slice() : null;
          if (komorki?.length > 1 && samNumer(komorki[0])) { komorki.shift(); normalizacja.usunieteNumery++; dane = komorki.join("\t"); }
          else if (bezNumeracji(dane) !== dane) { if (/^\s*[\d([]/.test(dane)) normalizacja.usunieteNumery++; dane = bezNumeracji(dane); }
          if (rekordy.length === 1 && komorki && (struktura.zrodlo === "tabela HTML" || rekord.includes('"') || rekord.includes("|"))) dane = komorki.join("\t");
          else if (rekordy.length === 1 && komorki?.length === 3 && komorki[2].includes("@") && rekord.includes(",")) dane = komorki.join("\t");
        }
        // Najpierw sklejamy łącznik, aby spacje przy nim nie udawały kolumn.
        const przygotowany = bezNumeracji(dane.normalize("NFC").replace(/\u00a0/g, " ")).split(/(\S*@\S*)/)
          .map(pole => pole.includes("@") ? pole : normalizujLaczniki(pole)).join("");
        const komorki = przygotowany.trim().split(/[\t;]| {2,}/)
          .flatMap(komorka => komorka.split(/(\S*@\S*)/)).map(normalizujNazwe).filter(Boolean)
          .flatMap(komorka => komorka.includes("@") ? [komorka] : kolumnyPrzecinka(komorka));
        const naglowki = komorki.slice(0, 2).map(normalizujTekst).join("|");
        if (["imię|nazwisko", "nazwisko|imię"].includes(naglowki)) {
          kolejnoscNaglowka = naglowki === "imię|nazwisko" ? "imie-nazwisko" : "nazwisko-imie";
          return;
        }
        const maile = komorki.filter(komorka => /^[^\s@,;]+@[^\s@,;]+\.[^\s@,;]+$/.test(komorka));
        const nazwa = komorki.filter(komorka => !maile.includes(komorka)).join(" ").replace(/\s+/g, " ").trim();
        const tokeny = nazwa.split(" ");
        if (maile.length > 1 || tokeny.length < 2 || tokeny.length > 6 ||
            !tokeny.every(token => /^\p{L}+(?:[-’']\p{L}+)*$/u.test(token))) {
          bledy.push({ wiersz: numerWiersza, wejscie: opis.surowe ?? rekord, powod: tokeny.length < 2 ? "Niekompletny rekord — podaj imię i nazwisko." : "Oczekiwano imienia i nazwiska oraz opcjonalnie adresu e-mail." });
          return;
        }
        const kolumnyNazwy = kolumnyMapowane || komorki.filter(komorka => komorka && !maile.includes(komorka));
        const jawneKolumnyNazwy = przygotowany.split(/[\t;]/).map(normalizujNazwe)
          .filter(komorka => komorka && !maile.includes(komorka)).length === 2 || kolumnyPrzecinka(normalizujNazwe(przygotowany)).length === 2;
        if (!mapowanie && kolumnyNazwy.length > 2) dodatkowe = [...kolumnyNazwy];
        osoby.push({ ...polaDodatkowe, nazwa, kolumnyNazwy, jawneKolumnyNazwy, kolejnoscKolumn, tozsamosc: kluczNazwy(nazwa), wejscie: rekordy.length > 1 ? rekord : opis.surowe ?? rekord,
          ...(dodatkowe.length ? { dodatkowe } : {}),
          wejscieZrodlowe: opis.surowe ?? wiersz,
          wejscieZnormalizowane: komorki.join("\t"), email: maile[0]?.toLowerCase() ?? "", wiersz: numerWiersza });
      });
    });
    if (osoby.length + bledy.length > 500) bledy.push({ wiersz: 0, powod: "Limit bezpieczeństwa: 500 osób." });
    bledy.forEach(blad => { blad.wynikAnalizy = blad.powod.startsWith("Niekompletny") ? "NIEKOMPLETNY" : "BŁĄD PARSOWANIA"; });
    normalizacja.rekordyZrodlowe = osoby.length + bledy.filter(blad => blad.wiersz > 0).length;
    normalizacja.tekstZrodlowy = struktura.wiersze.map(wiersz => wiersz.surowe ?? wiersz.wejscie).join("\n");
    normalizacja.tekst = osoby.map(osoba => [osoba.kolumnyNazwy.join(osoba.kolumnyNazwy.length === 2 && osoba.jawneKolumnyNazwy ? "\t" : " "), osoba.email].filter(Boolean).join("\t")).join("\n");
    if (normalizacja.ostrzezenia.length) osoby.forEach(osoba => { osoba.dodatkowe = [...(osoba.dodatkowe || []), ...normalizacja.ostrzezenia]; });
    normalizacja.bezpieczna = osoby.length > 0 && !bledy.length && !normalizacja.ostrzezenia.length && !osoby.some(osoba => osoba.dodatkowe?.length || osoba.rola || osoba.telefon || osoba.telefon2);
    if (normalizacja.zrodlo === "tabela HTML" && !normalizacja.rekordyZrodlowe && String(tekst ?? "").trim()) {
      const awaryjny = parsujListe(tekst);
      const ostrzezenie = "Tabela HTML nie zawiera rekordów — użyto tekstu. Sprawdź granice osób.";
      awaryjny.normalizacja.ostrzezenia.push(ostrzezenie);
      awaryjny.normalizacja.bezpieczna = false;
      awaryjny.osoby.forEach(osoba => { osoba.dodatkowe = [...(osoba.dodatkowe || []), ostrzezenie]; });
      return awaryjny;
    }
    return { osoby, bledy, normalizacja };
  }

  function przygotujWklejenieListy(wartosc, poczatek, koniec, tekst, html = "", kolejnosc = "auto") {
    const wynik = parsujListe(tekst, html);
    tekst = tekst || wynik.normalizacja.tekstZrodlowy;
    const osoby = rozwiazListe(wynik.osoby, kolejnosc);
    const bezpieczna = wynik.normalizacja.bezpieczna && osoby.every(osoba => osoba.kolejnoscPotwierdzona);
    const wstawka = bezpieczna ? wynik.normalizacja.tekst : tekst;
    const przed = wartosc.slice(0, poczatek), po = wartosc.slice(koniec);
    // Wstawianie wewnątrz nazwy pozostaje zwykłym wklejeniem, bez odgadywania granic.
    const granice = (!przed || /\n$/.test(przed)) && (!po || /^\r?\n/.test(po));
    const oczyszczona = bezpieczna && granice;
    const wybrana = oczyszczona ? wstawka : tekst;
    const czesci = [parsujListe(przed), wynik, parsujListe(po)];
    let przesuniecie = 0;
    const wynikCalosci = { osoby: [], bledy: [], normalizacja: wynik.normalizacja };
    czesci.forEach((czesc, indeks) => {
      for (const rodzaj of ["osoby", "bledy"]) wynikCalosci[rodzaj].push(...czesc[rodzaj].map(rekord => ({ ...rekord, wiersz: rekord.wiersz ? rekord.wiersz + przesuniecie : 0 })));
      przesuniecie += ([przed, tekst, po][indeks].match(/\n/g) || []).length;
    });
    if (wynikCalosci.osoby.length + wynikCalosci.bledy.filter(blad => blad.wiersz > 0).length > 500 && !wynikCalosci.bledy.some(blad => blad.wiersz === 0)) wynikCalosci.bledy.push({ wiersz: 0, powod: "Limit bezpieczeństwa: 500 osób." });
    return { wynik, wynikCalosci: granice ? wynikCalosci : null, oczyszczona, wartosc: przed + wybrana + po, oryginal: przed + tekst + po,
      kursor: przed.length + wybrana.length, kursorOryginalu: przed.length + tekst.length,
      calosc: poczatek === 0 && koniec === wartosc.length };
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

  const slowniki = typeof module !== "undefined" ? require("./slowniki-pesel.js") : globalThis.AsystentCRMSlownikiPESEL;
  const znaneImie = nazwa => Boolean(slowniki?.pierwsze(nazwa));
  const znaneDrugieImie = nazwa => Boolean(slowniki?.drugie(nazwa) || slowniki?.pierwsze(nazwa));

  function kandydaturyPESEL(czesci, wymagajNazwiska = true) {
    const kandydatury = [];
    for (const odwrotna of [false, true]) {
      for (let granica = 1; granica < czesci.length; granica++) {
        const imiona = odwrotna ? czesci.slice(granica) : czesci.slice(0, granica);
        const nazwisko = (odwrotna ? czesci.slice(0, granica) : czesci.slice(granica)).join(" ");
        if (imiona.length > 2 || !znaneImie(imiona[0]) || (imiona[1] && !znaneDrugieImie(imiona[1]))) continue;
        const liczbaNazwisk = slowniki?.nazwisko(nazwisko) || 0;
        if (liczbaNazwisk || !wymagajNazwiska) kandydatury.push({ odwrotna, granica, imie: imiona.join(" "), nazwisko,
          wystapieniaImienia: slowniki.pierwsze(imiona[0]), wystapieniaNazwiska: liczbaNazwisk });
      }
    }
    return kandydatury;
  }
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
      const pierwsze = znaneImie(czesci[0]);
      const drugie = znaneImie(czesci[1]);
      pewna = pierwsze !== drugie;
      odwrotna = drugie && !pierwsze;
    }
    let granica = odwrotna ? 1 : czesci.length - 1;
    if (kolejnosc === "auto") {
      const kandydatury = kandydaturyPESEL(czesci);
      // Statystyki opisują dowody; popularność nie rozstrzyga konkurencyjnych interpretacji.
      if (kandydatury.length === 1) {
        ({ odwrotna, granica } = kandydatury[0]);
        pewna = true;
      } else if (kandydatury.length > 1) pewna = false;
      return aktualizujNazwy({ ...osoba,
        firstName: odwrotna ? czesci.slice(granica).join(" ") : czesci.slice(0, granica).join(" "),
        lastName: odwrotna ? czesci.slice(0, granica).join(" ") : czesci.slice(granica).join(" "),
        kandydaturyPESEL: kandydatury, orientacja: odwrotna ? "LAST_FIRST" : "FIRST_LAST", kolejnoscPotwierdzona: pewna, decyzja: "" });
    }
    if (pewna && czesci.length > 2) {
      const zgodne = kandydaturyPESEL(czesci).filter(kandydatura => kandydatura.odwrotna === odwrotna);
      if (zgodne.length === 1) {
        granica = zgodne[0].granica;
        return aktualizujNazwy({ ...osoba, firstName: odwrotna ? czesci.slice(granica).join(" ") : czesci.slice(0, granica).join(" "),
          lastName: odwrotna ? czesci.slice(0, granica).join(" ") : czesci.slice(granica).join(" "),
          orientacja: odwrotna ? "LAST_FIRST" : "FIRST_LAST", kolejnoscPotwierdzona: true, decyzja: "" });
      }
      const mozliwe = kandydaturyPESEL(czesci, false).filter(kandydatura => kandydatura.odwrotna === odwrotna);
      pewna = zgodne.length === 0 && mozliwe.length === 1;
      if (mozliwe.length) granica = mozliwe[mozliwe.length - 1].granica;
    }
    return aktualizujNazwy({ ...osoba, firstName: odwrotna ? czesci.slice(granica).join(" ") : czesci.slice(0, granica).join(" "),
      lastName: odwrotna ? czesci.slice(0, granica).join(" ") : czesci.slice(granica).join(" "),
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
    // Większość listy nie potwierdza nieznanego ani niejednoznacznego rekordu.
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
      else if (osoba.decyzja === "pomin") stan = "pomin";
      else if (duplikat && !osoba.powtorzeniePotwierdzone) stan = "duplikat";
      else if ((listaCRM.some(rekord => kluczNazwy(rekord.nazwa) === klucz) && !osoba.powtorzeniePotwierdzone) || osoba.decyzja === "ta-sama") stan = "istnieje";
      else if (!osoba.kolejnoscPotwierdzona) stan = "kolejnosc";
      else if (osoba.dodatkowe?.length && !osoba.dodatkowePotwierdzone) stan = "bledny";
      else if (kandydaci.length && osoba.decyzja !== "nowa") stan = "mozliwy";
      const wynikAnalizy = stan === "gotowy" || stan === "istnieje" || stan === "pomin" ? "POPRAWNY" :
        !osoba.firstName || !osoba.lastName ? "NIEKOMPLETNY" : "WYMAGA SPRAWDZENIA";
      return { osoba, stan, kandydaci, wynikAnalizy };
    });
  }

  function podsumujOcenyImportu(oceny, bledy = []) {
    const kategorie = { gotowy: 0, istnieje: 0, duplikat: 0, pomin: 0, kolejnosc: 0, mozliwy: 0, bledny: 0 };
    for (const ocena of oceny) {
      if (!Object.hasOwn(kategorie, ocena.stan)) throw new Error("Nieznany stan oceny importu.");
      kategorie[ocena.stan]++;
    }
    const bledyParsera = bledy.filter(blad => blad.wiersz > 0).length;
    const poprawni = kategorie.gotowy + kategorie.istnieje + kategorie.duplikat + kategorie.pomin;
    return { rozpoznani: oceny.length, wszystkie: oceny.length + bledyParsera, poprawni,
      wymagajacy: kategorie.bledny + kategorie.kolejnosc + kategorie.mozliwy + bledyParsera,
      duplikaty: kategorie.duplikat, istniejacy: kategorie.istnieje, gotowi: kategorie.gotowy, pominieci: kategorie.pomin,
      bledyParsera, blokadaLimitu: bledy.some(blad => blad.wiersz === 0) };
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
    return wariant === "pusty-uczestnik" ? { ...domyslne, firstName: "______________________________________________", lastName: " ", email: "test@test.pl", kierownik: false, zrodlo: wariant } : domyslne;
  }

  function rodzajUczestnika(imie, nazwisko) {
    if (imie === "______________________________________________" && nazwisko === " ") return "pusty-uczestnik";
    return imie === "" && nazwisko === "" ? "pusty-formularz" : "normalny";
  }

  const funkcje = { przygotujWklejenieListy, podsumujOcenyImportu, domyslneUczestnika, rodzajUczestnika, normalizujTekst, normalizujNazwe, kluczNazwy, parsujListe, aktualizujNazwy, rozwiazListe, rozwiazKolejnosc, zamienImieNazwisko, ocenImport, odlegloscLevenshteina, podobneNazwy, porownajUczestnikow };
  globalThis.AsystentCRM = { ...globalThis.AsystentCRM, ...funkcje };
  if (typeof module !== "undefined") module.exports = funkcje;
})();
