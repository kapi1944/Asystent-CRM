(() => {
  "use strict";
  const { normalizujTekst } = globalThis.AsystentCRM;
  const polaZgloszenia = [
    ["tytul", "szkolenie", "Tytuł", ["tytuł", "tytuł szkolenia"], "tekst"],
    ["terminOd", "szkolenie", "Termin od", ["termin od", "data od"], "data"],
    ["terminDo", "szkolenie", "Termin do", ["termin do", "data do"], "data"],
    ["miastoSzkolenia", "szkolenie", "Miasto szkolenia", ["miasto", "miasto szkolenia", "miejscowość", "lokalizacja"], "tekst"],
    ["cenaNetto", "szkolenie", "Cena netto", ["cena netto"], "cena"],
    ["zakwaterowanie", "szkolenie", "Zakwaterowanie", ["zakwaterowanie"], "tekst"],
    ["certyfikat", "szkolenie", "Rodzaj certyfikatu", ["rodzaj certyfikatu"], "tekst"],
    ["zywienie", "szkolenie", "Preferencje żywieniowe", ["preferencje żywieniowe"], "tekst"],
    ["osoba", "osoba", "Imię i nazwisko", ["imię i nazwisko", "osoba kontaktowa"], "tekst"],
    ["emailOsoby", "osoba", "E-mail osoby", ["e-mail", "email", "e-mail osoby"], "email"],
    ["telefonOsoby", "osoba", "Telefon osoby", ["telefon", "telefon osoby"], "telefon"],
    ["uczestnik", "osoba", "Zgłaszający jest uczestnikiem", ["zgłaszający jest uczestnikiem"], "takNie"],
    ["rodzaj", "firma", "Rodzaj zgłoszenia", ["rodzaj zgłoszenia"], "tekst"],
    ["firma", "firma", "Firma", ["firma", "nazwa firmy"], "tekst"],
    ["ulica", "firma", "Ulica", ["ulica"], "tekst"],
    ["kod", "firma", "Kod pocztowy", ["kod pocztowy"], "kod"],
    ["miastoFirmy", "firma", "Miasto firmy", ["miasto", "miasto firmy"], "tekst"],
    ["telefonFirmy", "firma", "Telefon firmy", ["telefon", "telefon firmy"], "telefon"],
    ["emailFirmy", "firma", "E-mail firmy", ["e-mail", "email", "e-mail firmy"], "email"],
    ["nip", "firma", "NIP", ["nip"], "nip"],
    ["dostarczenieFaktury", "firma", "Sposób dostarczenia faktury", ["sposób dostarczenia faktury"], "tekst"],
    ["emailFaktury", "firma", "E-mail do faktury", ["e-mail do faktury"], "email"],
    ["uwagi", "firma", "Uwagi", ["uwagi"], "tekst"],
    ["srodkiPubliczne", "zgody", "Środki publiczne / art. 43", ["środki publiczne", "środki publiczne / art. 43", "art. 43"], "takNie"],
    ["zwolnienieVAT", "zgody", "Zwolnienie z VAT", ["zwolnienie z vat"], "takNie"],
    ["vat23", "zgody", "VAT 23%", ["vat 23%"], "takNie"],
    ["regulamin", "zgody", "Akceptacja regulaminu", ["akceptacja regulaminu"], "takNie"],
    ["daneOsobowe", "zgody", "Zgoda na dane osobowe", ["zgoda na dane osobowe"], "takNie"],
    ["marketing", "zgody", "Zgody marketingowe", ["zgody marketingowe"], "takNie"]
  ].map(([klucz, sekcja, etykieta, okreslenia, typ]) => ({ klucz, sekcja, etykieta, okreslenia, typ }));

  function normalizujWartosc(wartosc, typ) {
    const tekst = wartosc.trim();
    if (!tekst) throw new Error("Pusta wartość.");
    if (typ === "nip") {
      if (!/^[\d\s-]+$/.test(tekst) || tekst.replace(/[\s-]/g, "").length !== 10) throw new Error("NIP musi zawierać 10 cyfr; dozwolone separatory to spacje i myślniki.");
      return tekst.replace(/[\s-]/g, "");
    }
    if (typ === "email") {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(tekst)) throw new Error("Nieprawidłowy e-mail.");
      return tekst.toLowerCase();
    }
    if (typ === "telefon") {
      if (!/^\+?[\d\s()-]+$/.test(tekst)) throw new Error("Nieprawidłowy telefon.");
      const telefon = tekst.replace(/[\s()-]/g, "");
      if (telefon.replace(/^\+/, "").length < 7 || telefon.replace(/^\+/, "").length > 15) throw new Error("Nieprawidłowa długość telefonu.");
      return telefon;
    }
    if (typ === "takNie") {
      const odpowiedz = normalizujTekst(tekst);
      if (!["tak", "nie"].includes(odpowiedz)) throw new Error("Oczekiwano Tak lub Nie.");
      return odpowiedz === "tak" ? "Tak" : "Nie";
    }
    if (typ === "kod") {
      if (!/^\d{2}-?\d{3}$/.test(tekst)) throw new Error("Oczekiwano polskiego kodu pocztowego.");
      return tekst.replace(/^(\d{2})-?(\d{3})$/, "$1-$2");
    }
    if (typ === "cena") {
      const cena = tekst.replace(/\s/g, "").replace(/(?:zł|pln)$/i, "");
      if (!/^\d+(?:[,.]\d{1,2})?$/.test(cena)) throw new Error("Niejasny format ceny.");
      return Number(cena.replace(",", ".")).toFixed(2);
    }
    if (typ === "data") {
      const czesci = tekst.match(/^(\d{4})-(\d{2})-(\d{2})$/) ?? tekst.match(/^(\d{2})[.-](\d{2})[.-](\d{4})$/);
      if (!czesci) throw new Error("Oczekiwano RRRR-MM-DD lub DD.MM.RRRR.");
      const [rok, miesiac, dzien] = czesci[1].length === 4 ? czesci.slice(1) : [czesci[3], czesci[2], czesci[1]];
      const data = new Date(`${rok}-${miesiac}-${dzien}T12:00:00Z`);
      if (!Number.isFinite(data.getTime()) || data.getUTCFullYear() !== Number(rok) || data.getUTCMonth() + 1 !== Number(miesiac) || data.getUTCDate() !== Number(dzien)) throw new Error("Nieprawidłowa data.");
      return `${rok}-${miesiac}-${dzien}`;
    }
    return tekst;
  }

  function parsujZgloszenie(tekst) {
    const dane = {};
    const bledy = [];
    const odrzucone = new Set();
    let sekcja = "";
    const sekcje = new Map([
      ["dane szkolenia", "szkolenie"], ["dane osoby", "osoba"],
      ["dane firmy", "firma"], ["dane firmy/faktury", "firma"], ["dane do faktury", "firma"],
      ["zgody", "zgody"], ["dodatkowe", "zgody"]
    ]);
    String(tekst).split(/\r?\n/).forEach((wiersz, indeks) => {
      const naglowek = normalizujTekst(wiersz.replace(/:\s*$/, ""));
      if (sekcje.has(naglowek)) { sekcja = sekcje.get(naglowek); return; }
      const para = wiersz.match(/^\s*([^:]+):\s*(.*)$/);
      if (!para) return;
      const nazwa = normalizujTekst(para[1]);
      const wszystkie = polaZgloszenia.filter(pole => pole.okreslenia.includes(nazwa));
      const kandydaci = sekcja ? wszystkie.filter(pole => pole.sekcja === sekcja || pole.sekcja === "zgody") : wszystkie;
      if (kandydaci.length !== 1) {
        bledy.push({ wiersz: indeks + 1, powod: kandydaci.length ? `Niejednoznaczne pole „${para[1]}”. Dodaj nagłówek sekcji.` : `Nie rozpoznano pola „${para[1]}” w tej sekcji.` });
        return;
      }
      const pole = kandydaci[0];
      try {
        const wartosc = normalizujWartosc(para[2], pole.typ);
        if (odrzucone.has(pole.klucz)) return;
        if (dane[pole.klucz] !== undefined && dane[pole.klucz] !== wartosc) {
          delete dane[pole.klucz];
          odrzucone.add(pole.klucz);
          throw new Error(`Sprzeczne wartości pola „${pole.etykieta}”.`);
        }
        dane[pole.klucz] = wartosc;
      } catch (blad) {
        delete dane[pole.klucz];
        odrzucone.add(pole.klucz);
        bledy.push({ wiersz: indeks + 1, powod: `${pole.etykieta}: ${blad.message}` });
      }
    });
    return { dane, bledy };
  }

  const funkcje = { polaZgloszenia, normalizujWartosc, parsujZgloszenie };
  Object.assign(globalThis.AsystentCRM, funkcje);
  if (typeof module !== "undefined") module.exports = funkcje;
})();
