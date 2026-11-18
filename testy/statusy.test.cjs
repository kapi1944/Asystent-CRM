"use strict";
const testuj = require("node:test");
const sprawdz = require("node:assert/strict");
const uczestnicy = require("../uczestnicy.js");
const statusy = require("../statusy.js");

testuj("Katalog określa pięć typów oraz pełny model każdego statusu", () => {
  const typy = new Set();
  for (const kod of Object.keys(statusy.definicjeStatusow)) {
    const status = statusy.utworzStatus(kod);
    typy.add(status.typ);
    for (const pole of ["kod", "typ", "tytul", "komunikat", "szczegoly", "dzialanie", "kontekst", "czas"]) sprawdz.ok(Object.hasOwn(status, pole));
    sprawdz.equal(status.kod, kod);
    sprawdz.ok(Number.isFinite(Date.parse(status.czas)));
  }
  sprawdz.deepEqual([...typy].sort(), ["ERROR", "INFO", "PROGRESS", "SUCCESS", "WARNING"]);
  sprawdz.throws(() => statusy.utworzStatus("nieznany"), TypeError);
  sprawdz.equal(statusy.utworzStatus("CRM_FORM_RECOGNIZED", { komunikat: "dowolny tekst" }).typ, "SUCCESS");
});
testuj("Podsumowanie stanowi rozłączny podział i nie liczy błędu limitu jako osoby", () => {
  const oceny = ["gotowy", "istnieje", "duplikat", "pomin", "kolejnosc", "mozliwy", "bledny"].map(stan => ({ stan }));
  const wynik = uczestnicy.podsumujOcenyImportu(oceny, [{ wiersz: 1 }, { wiersz: 0 }]);
  sprawdz.equal(wynik.rozpoznani, 7);
  sprawdz.equal(wynik.wszystkie, 8);
  sprawdz.equal(wynik.poprawni, 4);
  sprawdz.equal(wynik.wymagajacy, 4);
  sprawdz.equal(wynik.poprawni + wynik.wymagajacy, wynik.wszystkie);
  sprawdz.equal(wynik.gotowi + wynik.istniejacy + wynik.duplikaty + wynik.pominieci, wynik.poprawni);
  sprawdz.equal(wynik.blokadaLimitu, true);
  sprawdz.equal(uczestnicy.podsumujOcenyImportu([]).wszystkie, 0);
});
testuj("Rzeczywista ocena fuzzy i edycja uczestnika aktualizują te same liczniki", () => {
  const osoby = uczestnicy.rozwiazListe(uczestnicy.parsujListe("Jan Kowalski\nAnna Nowak").osoby, "imie-nazwisko");
  const crm = [{ nazwa: "Jan Kowalskii" }];
  let wynik = uczestnicy.podsumujOcenyImportu(uczestnicy.ocenImport(osoby, crm));
  sprawdz.equal(wynik.poprawni, 1); sprawdz.equal(wynik.wymagajacy, 1); sprawdz.equal(wynik.gotowi, 1);
  osoby[0].decyzja = "nowa";
  wynik = uczestnicy.podsumujOcenyImportu(uczestnicy.ocenImport(osoby, crm));
  sprawdz.equal(wynik.gotowi, 2);
  osoby[1].lastName = "";
  wynik = uczestnicy.podsumujOcenyImportu(uczestnicy.ocenImport(osoby, crm));
  sprawdz.equal(wynik.gotowi, 1); sprawdz.equal(wynik.wymagajacy, 1);
  sprawdz.equal(wynik.poprawni + wynik.wymagajacy, wynik.wszystkie);
});
testuj("Rejestr ma limit 50, pomija powtórzenia i nie zatrzymuje komunikatów z danymi", () => {
  const rejestr = statusy.utworzRejestrStatusow();
  for (let wykonane = 0; wykonane < 70; wykonane++) rejestr.dodaj(statusy.utworzStatus("IMPORT_PROGRESS", { komunikat: "Jan Kowalski jan@example.pl", kontekst: { operacja: "import", wykonane } }));
  const ostatni = statusy.utworzStatus("IMPORT_PROGRESS", { kontekst: { operacja: "import", wykonane: 69 } });
  rejestr.dodaj(ostatni);
  const zdarzenia = rejestr.odczytaj();
  sprawdz.equal(zdarzenia.length, 50); sprawdz.equal(zdarzenia[0].kontekst.wykonane, 20);
  sprawdz.equal(JSON.stringify(zdarzenia).includes("Kowalski"), false);
  zdarzenia[0].kontekst.wykonane = -1;
  sprawdz.equal(rejestr.odczytaj()[0].kontekst.wykonane, 20);
});
testuj("Raport serwisowy odrzuca dane osobowe, surowe wyjątki i nieznane atrybuty", () => {
  const tajne = "Jan Kowalski jan@example.pl 1234567890";
  const status = statusy.utworzStatus("IMPORT_FAILED", { komunikat: tajne, szczegoly: tajne, kontekst: { operacja: tajne, wykonane: 2, firma: tajne, email: tajne } });
  const raport = statusy.generujRaportSerwisowy({ wersjaRozszerzenia: tajne, widok: tajne, formularz: tajne, adapter: tajne, polaczenie: tajne,
    import: { stan: "zatrzymany", wykonane: 2, razem: 3, osoby: tajne }, ostatniaOperacja: status, niezgodnosci: [tajne, "IMPORT_FAILED"], pola: tajne }, [status]);
  sprawdz.equal(JSON.stringify(raport).includes(tajne), false);
  sprawdz.equal(raport.bledyOstrzezenia[0].kod, "IMPORT_FAILED");
  sprawdz.deepEqual(raport.ostatniaOperacja.kontekst, { wykonane: 2 });
  sprawdz.equal(raport.import.stan, "zatrzymany");
  sprawdz.equal(Object.hasOwn(raport, "pola"), false);
});


testuj("Model postępu rozróżnia częściowe wykonanie i nie potwierdza zapisu serwera", () => {
  for (const stan of ["oczekujacy", "trwa", "anulowany", "zatrzymany", "blad", "czesciowy"]) {
    const wynik = statusy.modelPostepu({ stan, etap: "pola", razem: 50, wykonane: 18, bledy: 1 });
    sprawdz.equal(wynik.stan, stan); sprawdz.equal(wynik.pozostalo, 32);
    sprawdz.equal(wynik.wykonane + wynik.pozostalo, wynik.razem);
    sprawdz.equal(wynik.zapisSerwera, "niepotwierdzony");
  }
  sprawdz.equal(statusy.modelPostepu({ stan: "zakonczony", razem: 50, wykonane: 18 }).stan, "czesciowy");
  sprawdz.equal(statusy.modelPostepu({ stan: "zakonczony", razem: 50, wykonane: 50 }).stan, "zakonczony");
  const raport = statusy.generujRaportSerwisowy({ import: { stan: "trwa", razem: 50, wykonane: 18, etap: "pola", bledy: 1, nazwisko: "Tajne" } });
  sprawdz.equal(raport.import.pozostalo, 32); sprawdz.equal(raport.import.bledy, 1);
  sprawdz.equal(JSON.stringify(raport).includes("Tajne"), false);
});
