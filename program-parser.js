(() => {
  "use strict";
  const sekcje = /^(tytuł(?: szkolenia)?|nazwa szkolenia|cel(?: szkolenia)?|cele szczegółowe|grupa docelowa|liczba godzin|czas trwania|metody(?: pracy)?|materiały(?: szkoleniowe)?|prowadzący|trener|program(?: szkolenia)?|harmonogram)\s*(?::\s*(.*))?$/i;
  function rozpoznajCzas(tekst) {
    const godziny = tekst.match(/\b([01]?\d|2[0-3])[:.]([0-5]\d)\s*[-–—]\s*([01]?\d|2[0-3])[:.]([0-5]\d)\b/);
    const czas = tekst.match(/\b(\d+(?:[.,]\d+)?)\s*(min(?:ut(?:a|y)?)?|godz(?:\.|in(?:a|y)?)?|h)\b/i);
    return { godziny: godziny ? `${godziny[1].padStart(2, "0")}:${godziny[2]}–${godziny[3].padStart(2, "0")}:${godziny[4]}` : "",
      minuty: czas ? Number(czas[1].replace(",", ".")) * (/^(godz|h)/i.test(czas[2]) ? 60 : 1) : null };
  }
  function parsujProgram(tekst) {
    const program = { wersja: 1, zrodlo: tekst, tytul: "", bloki: [] };
    let blok;
    let pierwszy = true;
    for (const wiersz of tekst.replace(/\r\n?/g, "\n").split("\n")) {
      const tresc = wiersz.trim();
      const sekcja = tresc.match(sekcje);
      const modul = /^(?:moduł|blok(?: tematyczny)?|przerwa)(?=\s|:|$)/i.test(tresc) || /^\d+\.\s+/.test(tresc) || /^#{1,6}\s+/.test(tresc);
      if (pierwszy && tresc && !sekcja && !modul && !/^[-•*]\s/.test(tresc)) {
        program.tytul = tresc; pierwszy = false; continue;
      }
      if (tresc) pierwszy = false;
      if (sekcja && /^(tytuł|nazwa)/i.test(sekcja[1]) && !program.tytul) {
        program.tytul = sekcja[2] || "";
        blok = { rodzaj: "sekcja", tytul: sekcja[1], opis: sekcja[2] || "", czas: "", godziny: "", punkty: [] };
        program.bloki.push(blok); continue;
      }
      if (sekcja || modul) {
        const czas = rozpoznajCzas(tresc);
        blok = { rodzaj: sekcja ? "sekcja" : "modul", tytul: sekcja ? sekcja[1] : tresc.replace(/^#+\s*/, ""),
          opis: sekcja ? sekcja[2] || "" : "", czas: czas.minuty === null ? "" : String(czas.minuty), godziny: czas.godziny, punkty: [] };
        program.bloki.push(blok); continue;
      }
      if (!blok) { blok = { rodzaj: "tekst", tytul: "Treść do korekty", opis: "", czas: "", godziny: "", punkty: [] }; program.bloki.push(blok); }
      const numer = tresc.match(/^(\d+(?:\.\d+)+)\.?\s+(.*)$/);
      const lista = tresc.match(/^[-•*]\s+(.*)$/);
      if (numer || lista) {
        const wciecie = wiersz.match(/^\s*/)[0].replace(/\t/g, "    ").length;
        blok.punkty.push({ tekst: numer ? numer[2] : lista[1], poziom: numer ? numer[1].split(".").length - 2 : Math.floor(wciecie / 2), rodzaj: "punkt", oznaczenie: numer ? numer[1] : "" });
      } else if (blok.punkty.length) blok.punkty.push({ tekst: wiersz, poziom: 0, rodzaj: "akapit", oznaczenie: "" });
      else blok.opis += (blok.opis ? "\n" : "") + wiersz;
    }
    return program;
  }
  // Model jest niezależny od DOM; przyszłe eksportery mogą pobierać ten sam program.
  const eksport = { parsujProgram, rozpoznajCzas };
  if (typeof module !== "undefined") module.exports = eksport;
  else globalThis.ProgramSzkolenia = eksport;
})();
