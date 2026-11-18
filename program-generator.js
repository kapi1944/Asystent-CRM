(() => {
  "use strict";
  const element = nazwa => document.getElementById(nazwa);
  let program = { wersja: 1, zrodlo: "", tytul: "", bloki: [] };
  function dodaj(rodzic, znacznik, tekst, klasa = "") {
    const wezel = document.createElement(znacznik); wezel.textContent = tekst; wezel.className = klasa; rodzic.append(wezel); return wezel;
  }
  function przycisk(rodzic, tekst, akcja, niedostepny = false) {
    const nowy = dodaj(rodzic, "button", tekst); if (tekst.startsWith("Usuń")) nowy.className = "niebezpieczny ikona-usun"; nowy.disabled = niedostepny; nowy.addEventListener("click", akcja); return nowy;
  }
  function pole(rodzic, etykieta, wartosc, zmien, wielowierszowe = false) {
    const opis = dodaj(rodzic, "label", etykieta);
    const nowe = document.createElement(wielowierszowe ? "textarea" : "input");
    if (wielowierszowe) nowe.rows = 3; else nowe.type = "text";
    nowe.value = wartosc; opis.append(nowe); nowe.addEventListener("input", () => zmien(nowe.value)); return nowe;
  }
  function przenies(lista, indeks, kierunek) {
    const cel = indeks + kierunek;
    if (cel < 0 || cel >= lista.length) return;
    [lista[indeks], lista[cel]] = [lista[cel], lista[indeks]];
    pokazEdycje();
  }
  function pokazEdycje() {
    element("tytul").value = program.tytul;
    element("bloki").replaceChildren();
    program.bloki.forEach((blok, indeks) => {
      const kontener = dodaj(element("bloki"), "section", "", "blok");
      dodaj(kontener, "h2", (blok.rodzaj === "modul" ? "Moduł " : "Blok ") + (indeks + 1));
      pole(kontener, "Tytuł bloku", blok.tytul, wartosc => { blok.tytul = wartosc; });
      pole(kontener, "Opis / nierozpoznana treść", blok.opis, wartosc => { blok.opis = wartosc; }, true);
      const czasy = dodaj(kontener, "div", "", "pola-czasu");
      const czas = pole(czasy, "Czas trwania (minuty)", blok.czas, wartosc => { blok.czas = wartosc; }); czas.type = "number"; czas.min = "0"; czas.step = "any";
      pole(czasy, "Godziny (np. 09:00–10:30)", blok.godziny, wartosc => { blok.godziny = wartosc; });
      blok.punkty.forEach((punkt, numer) => {
        const wiersz = dodaj(kontener, "div", "", "punkt");
        wiersz.style.marginLeft = Math.min(punkt.poziom, 8) * 16 + "px";
        pole(wiersz, punkt.rodzaj === "akapit" ? "Akapit do korekty" : "Punkt " + (punkt.oznaczenie || numer + 1), punkt.tekst, wartosc => { punkt.tekst = wartosc; }, true);
        przycisk(wiersz, "Wyżej", () => przenies(blok.punkty, numer, -1), numer === 0);
        przycisk(wiersz, "Niżej", () => przenies(blok.punkty, numer, 1), numer === blok.punkty.length - 1);
        przycisk(wiersz, "Dodaj podpunkt", () => { blok.punkty.splice(numer + 1, 0, { tekst: "", poziom: punkt.poziom + 1, rodzaj: "punkt", oznaczenie: "" }); pokazEdycje(); });
        przycisk(wiersz, "Usuń punkt", () => { blok.punkty.splice(numer, 1); pokazEdycje(); });
      });
      przycisk(kontener, "Dodaj punkt", () => { blok.punkty.push({ tekst: "", poziom: 0, rodzaj: "punkt", oznaczenie: "" }); pokazEdycje(); });
      przycisk(kontener, "Moduł wyżej", () => przenies(program.bloki, indeks, -1), indeks === 0);
      przycisk(kontener, "Moduł niżej", () => przenies(program.bloki, indeks, 1), indeks === program.bloki.length - 1);
      przycisk(kontener, "Usuń blok", () => { program.bloki.splice(indeks, 1); pokazEdycje(); });
    });
  }
  function pokazPodglad() {
    const podglad = element("podglad"); podglad.replaceChildren();
    dodaj(podglad, "h1", program.tytul || "Program szkolenia");
    for (const blok of program.bloki) {
      dodaj(podglad, "h2", blok.tytul);
      if (blok.godziny || blok.czas) dodaj(podglad, "p", [blok.godziny, blok.czas ? blok.czas + " min" : ""].filter(Boolean).join(" · "));
      if (blok.opis) dodaj(podglad, "p", blok.opis);
      for (const punkt of blok.punkty) {
        const tresc = dodaj(podglad, "p", (punkt.rodzaj === "punkt" ? (punkt.oznaczenie ? punkt.oznaczenie + " " : "• ") : "") + punkt.tekst);
        tresc.style.marginLeft = Math.min(punkt.poziom, 8) * 20 + "px";
      }
    }
  }
  for (const tryb of ["edycja", "podglad"]) element("tryb-" + tryb).addEventListener("click", () => {
    element("edycja").hidden = tryb !== "edycja"; element("podglad").hidden = tryb !== "podglad";
    for (const nazwa of ["edycja", "podglad"]) element("tryb-" + nazwa).setAttribute("aria-pressed", String(nazwa === tryb));
    if (tryb === "podglad") pokazPodglad();
  });
  element("tytul").addEventListener("input", () => { program.tytul = element("tytul").value; });
  element("parsuj-program").addEventListener("click", () => {
    program = globalThis.ProgramSzkolenia.parsujProgram(element("zrodlo").value);
    pokazEdycje(); pokazPodglad();
    element("status").textContent = "Rozpoznano " + program.bloki.length + " bloków. Sprawdź podział i treść; oryginał pozostaje w polu wejściowym.";
  });
  element("dodaj-modul").addEventListener("click", () => {
    program.bloki.push({ rodzaj: "modul", tytul: "Nowy moduł", opis: "", czas: "", godziny: "", punkty: [] }); pokazEdycje();
  });
})();
