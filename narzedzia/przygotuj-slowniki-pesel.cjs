"use strict";
const pliki = require("node:fs");
const sciezka = require("node:path");
const kryptografia = require("node:crypto");
const { gzipSync: spakuj } = require("node:zlib");
const { spawnSync: uruchom } = require("node:child_process");
const katalog = sciezka.resolve(__dirname, "..");
const katalogWersji = sciezka.join(katalog, "dane-pesel");
const suma = dane => kryptografia.createHash("sha256").update(dane).digest("hex");
const normalizuj = tekst => tekst.normalize("NFC").toLocaleLowerCase("pl-PL").trim().replace(/\s+/g, " ").replace(/\s*[-‐‑–]\s*/gu, "-");

function odczytajCSV(tekst) {
  tekst = tekst.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const separator = tekst.split("\n", 1)[0].includes(";") ? ";" : ",";
  const wiersze = [];
  let wiersz = [], pole = "", cytowane = false, zamkniete = false;
  for (let indeks = 0; indeks <= tekst.length; indeks++) {
    const znak = tekst[indeks];
    if (cytowane) {
      if (znak === undefined) throw new Error("Niezamknięte pole CSV.");
      if (znak === '"') {
        if (tekst[indeks + 1] === '"') { pole += '"'; indeks++; }
        else { cytowane = false; zamkniete = true; }
      } else pole += znak;
    } else if (znak === separator || znak === "\n" || znak === undefined) {
      wiersz.push(pole); pole = ""; zamkniete = false;
      if (znak !== separator) {
        if (wiersz.some(wartosc => wartosc.trim())) wiersze.push(wiersz);
        wiersz = [];
      }
    } else if (znak === '"' && !pole && !zamkniete) cytowane = true;
    else {
      if (zamkniete || znak === '"') throw new Error("Nieprawidłowe cytowanie CSV.");
      pole += znak;
    }
  }
  return wiersze;
}

function walidujNaglowki(naglowki, rodzaj) {
  naglowki = naglowki?.map(nazwa => nazwa.trim().toLocaleUpperCase("pl-PL"));
  const kolumnaHasla = rodzaj === "nazwiska" ? "NAZWISKO AKTUALNE" : rodzaj === "pierwsze" ? "IMIĘ_PIERWSZE" : "IMIĘ_DRUGIE";
  const dozwolone = [kolumnaHasla, "PŁEĆ", "LICZBA_WYSTĄPIEŃ", "LICZBA"];
  if (!naglowki || new Set(naglowki).size !== naglowki.length || naglowki.some(nazwa => !dozwolone.includes(nazwa)) ||
      !naglowki.includes(kolumnaHasla) || naglowki.filter(nazwa => ["LICZBA_WYSTĄPIEŃ", "LICZBA"].includes(nazwa)).length !== 1) throw new Error("Zmieniony schemat CSV: " + naglowki);
  return { naglowki, indeksHasla: naglowki.indexOf(kolumnaHasla), indeksLiczby: naglowki.findIndex(nazwa => ["LICZBA_WYSTĄPIEŃ", "LICZBA"].includes(nazwa)) };
}

function walidujCSV(bajty, rodzaj) {
  const wiersze = odczytajCSV(new TextDecoder("utf-8", { fatal: true }).decode(bajty));
  const { naglowki, indeksHasla, indeksLiczby } = walidujNaglowki(wiersze.shift(), rodzaj);
  const hasla = new Map();
  let lacznaLiczba = 0, pominieteTechniczne = 0;
  for (const wiersz of wiersze) {
    if (wiersz.length !== naglowki.length) throw new Error("Niezgodna liczba kolumn CSV.");
    const haslo = normalizuj(wiersz[indeksHasla]);
    const liczba = Number(wiersz[indeksLiczby]);
    if (!/^\d+$/.test(wiersz[indeksLiczby]) || !Number.isSafeInteger(liczba) || liczba < 2 || !haslo || /[\t\n\r\u0000]/.test(haslo)) throw new Error("Nieprawidłowe hasło lub statystyka CSV.");
    lacznaLiczba += liczba;
    // Brak drugiego imienia jest znacznikiem rejestru, a nie imieniem uczestnika.
    if (rodzaj === "drugie" && ["-", "brak"].includes(haslo)) { pominieteTechniczne++; continue; }
    hasla.set(haslo, (hasla.get(haslo) || 0) + liczba);
  }
  if (!wiersze.length) throw new Error("Pusty słownik.");
  return { hasla, naglowki, wiersze: wiersze.length, lacznaLiczba, pominieteTechniczne };
}

function wybierzZasoby(zasoby, numer) {
  const wybrane = [];
  for (const rodzaj of numer === 1667 ? ["pierwsze", "drugie"] : ["nazwiska"]) {
    for (const odmiana of ["męski", "żeński"]) {
      const pasujace = zasoby.filter(zasob => {
        const opis = zasob.attributes;
        return opis.title.toLocaleLowerCase("pl-PL").includes(odmiana) && !/wojew|zameldowania/i.test(opis.title) &&
          (rodzaj === "nazwiska" || opis.title.includes("imię " + rodzaj)) && opis.csv_download_url && /^\d{4}-\d{2}-\d{2}$/.test(opis.data_date);
      }).sort((pierwszy, drugi) => drugi.attributes.data_date.localeCompare(pierwszy.attributes.data_date));
      if (!pasujace.length || (pasujace[1] && pasujace[0].attributes.data_date === pasujace[1].attributes.data_date)) throw new Error("Brak jednoznacznego najnowszego CSV: " + rodzaj + " " + odmiana);
      wybrane.push({ ...pasujace[0], rodzaj, zbior: numer });
    }
  }
  return wybrane;
}

async function pobierz(adres) {
  const adresURL = new URL(adres);
  if (adresURL.protocol !== "https:" || !["api.dane.gov.pl", "dane.gov.pl"].includes(adresURL.hostname)) throw new Error("Niedozwolone źródło danych.");
  const odpowiedz = await fetch(adresURL, { signal: AbortSignal.timeout(120000), redirect: "error", headers: { Accept: "application/vnd.api+json, text/csv" } });
  if (!odpowiedz.ok) throw new Error("Błąd pobierania: " + odpowiedz.status + " " + adres);
  if (Number(odpowiedz.headers.get("content-length")) > 25000000) throw new Error("Za duży zasób.");
  const fragmenty = [];
  let rozmiar = 0;
  for await (const fragment of odpowiedz.body) {
    rozmiar += fragment.length;
    if (rozmiar > 25000000) throw new Error("Przekroczony limit pobierania.");
    fragmenty.push(fragment);
  }
  return Buffer.concat(fragmenty);
}

async function aktualizuj() {
  const wybrane = [], zbiory = [];
  for (const numer of [1667, 1681]) {
    const adres = `https://api.dane.gov.pl/1.4/datasets/${numer}/`;
    const zbior = JSON.parse(await pobierz(adres)).data;
    if (zbior.attributes.license_name !== "CC0 1.0" || Object.keys(zbior.attributes.current_condition_descriptions || {}).length) throw new Error("Zmienione warunki ponownego wykorzystania; wymagana weryfikacja.");
    zbiory.push({ numer, adres, dane: zbior.attributes });
    let nastepna = adres + "resources?page=1&per_page=100";
    const zasoby = [];
    const odwiedzone = new Set();
    while (nastepna) {
      if (odwiedzone.has(nastepna) || odwiedzone.size >= 50) throw new Error("Nieprawidłowa paginacja zasobów.");
      odwiedzone.add(nastepna);
      const strona = JSON.parse(await pobierz(nastepna));
      zasoby.push(...strona.data);
      nastepna = strona.links?.next || null;
    }
    wybrane.push(...wybierzZasoby(zasoby, numer));
  }
  if (new Set(wybrane.map(zasob => zasob.attributes.data_date)).size !== 1) throw new Error("Niespójne daty sześciu zasobów; wymagana weryfikacja kompletności wydania.");
  const pobrane = [];
  for (const zasob of wybrane) {
    if (!/^\d+$/.test(zasob.id)) throw new Error("Nieprawidłowy identyfikator zasobu.");
    const opis = zasob.attributes;
    if (!Number.isSafeInteger(opis.csv_file_size) || opis.csv_file_size < 10000 || opis.csv_file_size > 25000000) throw new Error("Nieprawidłowy deklarowany rozmiar CSV.");
    const probka = JSON.parse(await pobierz(`https://api.dane.gov.pl/1.4/resources/${zasob.id}/data?page=1&per_page=1`));
    const schemat = walidujNaglowki(Object.values(probka.meta.headers_map), zasob.rodzaj).naglowki;
    if (!Number.isSafeInteger(probka.meta.count) || probka.meta.count < 1 || probka.data.length !== 1) throw new Error("Brak kompletnego opisu zasobu.");
    const adres = opis.csv_file_url || opis.csv_download_url;
    const bajty = await pobierz(adres);
    if (bajty.length !== opis.csv_file_size) throw new Error("Niezgodny rozmiar CSV: " + zasob.id);
    const wynik = walidujCSV(bajty, zasob.rodzaj);
    if (wynik.wiersze !== probka.meta.count || JSON.stringify(wynik.naglowki) !== JSON.stringify(schemat)) throw new Error("CSV nie zgadza się ze schematem lub liczbą wierszy portalu.");
    const minimum = zasob.rodzaj === "nazwiska" ? 100000 : 5000;
    if (wynik.wiersze < minimum) throw new Error("Niekompletny słownik: " + zasob.id);
    pobrane.push({ zasob, bajty, wynik, adres, schemat, liczbaWierszyPortalu: probka.meta.count });
  }
  const wersja = wybrane[0].attributes.data_date + "-" + suma(Buffer.concat(pobrane.map(wpis => wpis.bajty))).slice(0, 12);
  const folder = sciezka.join(katalogWersji, wersja);
  pliki.mkdirSync(folder, { recursive: true });
  const metadane = { schemat: 1, wersja, sprawdzono: new Date().toISOString(), zbiory, zasoby: [] };
  for (const { zasob, bajty, wynik, adres, schemat, liczbaWierszyPortalu } of pobrane) {
    const plik = zasob.id + ".csv";
    const opis = { id: zasob.id, zbior: zasob.zbior, rodzaj: zasob.rodzaj, tytul: zasob.attributes.title, data: zasob.attributes.data_date,
      adres, plik, bajty: bajty.length, sha256: suma(bajty), naglowki: wynik.naglowki, schematPrzedPobraniem: schemat, liczbaWierszyPortalu,
      wiersze: wynik.wiersze, lacznaLiczba: wynik.lacznaLiczba, pominieteTechniczne: wynik.pominieteTechniczne };
    pliki.writeFileSync(sciezka.join(folder, plik), bajty);
    metadane.zasoby.push(opis);
  }
  const plikMetadanych = sciezka.join(folder, "zrodla.json");
  pliki.writeFileSync(plikMetadanych, JSON.stringify(metadane, null, 2) + "\n");
  console.log("Zweryfikowane źródła: " + wersja + ". Przebuduj i przetestuj przed aktywacją.");
  return wersja;
}

function pakujIndeks(hasla) {
  const koszyki = {};
  for (const haslo of [...hasla.keys()].sort()) {
    const prefiks = haslo.slice(0, 2);
    const liczby = hasla.get(haslo).map(liczba => liczba.toString(36));
    koszyki[prefiks] = (koszyki[prefiks] || "") + haslo.slice(2) + "\t" + liczby.join("\t") + "\n";
  }
  return koszyki;
}

function zbuduj(wersja) {
  if (!/^\d{4}-\d{2}-\d{2}-[a-f0-9]{12}$/.test(wersja)) throw new Error("Nieprawidłowa wersja.");
  const folder = sciezka.join(katalogWersji, wersja);
  const metadane = JSON.parse(pliki.readFileSync(sciezka.join(folder, "zrodla.json"), "utf8"));
  if (metadane.schemat !== 1 || metadane.wersja !== wersja || metadane.zasoby.length !== 6) throw new Error("Niekompletne metadane.");
  if (["pierwsze", "drugie", "nazwiska"].some(rodzaj => metadane.zasoby.filter(zasob => zasob.rodzaj === rodzaj).length !== 2) || new Set(metadane.zasoby.map(zasob => zasob.id)).size !== 6) throw new Error("Brak wymaganych kategorii źródeł.");
  const imiona = new Map(), nazwiska = new Map();
  for (const zasob of metadane.zasoby) {
    if (!/^\d+\.csv$/.test(zasob.plik)) throw new Error("Nieprawidłowa ścieżka CSV.");
    const bajty = pliki.readFileSync(sciezka.join(folder, zasob.plik));
    if (suma(bajty) !== zasob.sha256 || bajty.length !== zasob.bajty) throw new Error("Niezgodna integralność: " + zasob.plik);
    const wynik = walidujCSV(bajty, zasob.rodzaj);
    if (wynik.wiersze !== zasob.wiersze || wynik.wiersze !== zasob.liczbaWierszyPortalu || wynik.lacznaLiczba !== zasob.lacznaLiczba || JSON.stringify(wynik.naglowki) !== JSON.stringify(zasob.schematPrzedPobraniem)) throw new Error("Niezgodna kompletność CSV.");
    const indeks = zasob.rodzaj === "nazwiska" ? nazwiska : imiona;
    const pozycja = zasob.rodzaj === "drugie" ? 1 : 0;
    for (const [haslo, liczba] of wynik.hasla) {
      const liczby = indeks.get(haslo) || (indeks === imiona ? [0, 0] : [0]);
      liczby[pozycja] += liczba;
      indeks.set(haslo, liczby);
    }
  }
  const dane = { wersja, imiona: pakujIndeks(imiona), nazwiska: pakujIndeks(nazwiska) };
  const kod = '/* Oficjalne statystyki PESEL; CC0 1.0. Wygenerowano lokalnie. */\n(() => { const dane = ' + JSON.stringify(dane) + '; globalThis.AsystentCRMDanePESEL = dane; if (typeof module !== "undefined") module.exports = dane; })();\n';
  const raport = { wersja, csvBajty: metadane.zasoby.reduce((razem, zasob) => razem + zasob.bajty, 0),
    przedOptymalizacjaBajty: Buffer.byteLength(JSON.stringify({ imiona: [...imiona], nazwiska: [...nazwiska] })),
    indeksBajty: Buffer.byteLength(kod), gzipBajty: spakuj(kod).length, imiona: imiona.size, nazwiska: nazwiska.size, sha256: suma(kod) };
  if (raport.indeksBajty > 16000000) throw new Error("Przekroczony budżet indeksu 16 MB.");
  pliki.writeFileSync(sciezka.join(folder, "slowniki-pesel-dane.js"), kod);
  pliki.writeFileSync(sciezka.join(folder, "rozmiary.json"), JSON.stringify(raport, null, 2) + "\n");
  console.log(JSON.stringify(raport, null, 2));
  return raport;
}

function uruchomTesty(wersja, poprzednia) {
  for (const argumenty of [["--test", "--test-isolation=none", "--test-reporter=dot", "testy/*.test.cjs"],
    ["--expose-gc", "testy/pesel-pomiary.cjs", wersja, ...(poprzednia && poprzednia !== wersja ? [poprzednia] : [])]]) {
    const wynik = uruchom(process.execPath, argumenty, { cwd: katalog, stdio: "inherit" });
    if (wynik.status !== 0) throw new Error("Niepowodzenie regresji PESEL.");
  }
}

function aktywuj(wersja, przywracanie = false) {
  zbuduj(wersja);
  const folder = sciezka.join(katalogWersji, wersja);
  const plikIndeksu = sciezka.join(katalog, "slowniki-pesel-dane.js");
  const plikMetadanych = sciezka.join(katalog, "slowniki-pesel-zrodla.json");
  const poprzedniIndeks = pliki.existsSync(plikIndeksu) ? pliki.readFileSync(plikIndeksu) : null;
  const poprzednieMetadane = pliki.existsSync(plikMetadanych) ? pliki.readFileSync(plikMetadanych) : null;
  const poprzednia = poprzednieMetadane ? JSON.parse(poprzednieMetadane).wersja : null;
  try {
    pliki.copyFileSync(sciezka.join(folder, "slowniki-pesel-dane.js"), plikIndeksu);
    uruchomTesty(wersja, przywracanie ? null : poprzednia);
    const metadane = JSON.parse(pliki.readFileSync(sciezka.join(folder, "zrodla.json"), "utf8"));
    metadane.indeks = JSON.parse(pliki.readFileSync(sciezka.join(folder, "rozmiary.json"), "utf8"));
    pliki.writeFileSync(plikMetadanych, JSON.stringify(metadane, null, 2) + "\n");
  } catch (blad) {
    if (poprzedniIndeks) pliki.writeFileSync(plikIndeksu, poprzedniIndeks);
    else if (pliki.existsSync(plikIndeksu)) pliki.unlinkSync(plikIndeksu);
    if (poprzednieMetadane) pliki.writeFileSync(plikMetadanych, poprzednieMetadane);
    throw blad;
  }
  console.log("Aktywna wersja słowników: " + wersja);
}

function sprawdzWydanie() {
  const metadane = JSON.parse(pliki.readFileSync(sciezka.join(katalog, "slowniki-pesel-zrodla.json"), "utf8"));
  const raport = zbuduj(metadane.wersja);
  const indeks = pliki.readFileSync(sciezka.join(katalog, "slowniki-pesel-dane.js"));
  if (suma(indeks) !== raport.sha256 || metadane.indeks.sha256 !== raport.sha256) throw new Error("Aktywny indeks różni się od zweryfikowanych źródeł. Użyj aktywuj WERSJA.");
  uruchomTesty(metadane.wersja);
  return metadane;
}

if (require.main === module) (async () => {
  const [polecenie, wersja] = process.argv.slice(2);
  if (polecenie === "aktualizuj") await aktualizuj();
  else if (polecenie === "buduj") zbuduj(wersja);
  else if (polecenie === "aktywuj") aktywuj(wersja);
  else if (polecenie === "przywroc") aktywuj(wersja, true);
  else if (polecenie === "sprawdz") sprawdzWydanie();
  else throw new Error("Użycie: node narzedzia/przygotuj-slowniki-pesel.cjs aktualizuj | buduj WERSJA | aktywuj WERSJA | przywroc WERSJA | sprawdz");
})().catch(blad => { console.error(blad.message); process.exitCode = 1; });
module.exports = { normalizuj, odczytajCSV, walidujCSV, wybierzZasoby, pakujIndeks, zbuduj };
