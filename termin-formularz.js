(() => {
  "use strict";
  const adresTerminu = "/cmr/wavepanel/szko_term_adm.php";
  function jednoPole(kontener, selektor) {
    const pola = kontener.querySelectorAll(selektor);
    return pola.length === 1 ? pola[0] : null;
  }

  function znajdzTerminy() {
    if (location.pathname !== adresTerminu) return null;
    const formularz = jednoPole(document, "form#forma");
    if (!formularz) return null;
    const poleOd = jednoPole(formularz, '#picker1 input#adm_czas[name="params[czas1]"][type="text"]');
    const poleDo = jednoPole(formularz, '#picker2 input#adm_czas1[name="params[czas2]"][type="text"]');
    if (poleOd?.form !== formularz || poleDo?.form !== formularz) return null;
    return { formularz, poleOd, poleDo };
  }

  function rozpoznajNowyTermin() {
    const terminy = znajdzTerminy();
    if (!terminy) return null;
    const { formularz } = terminy;
    const [tryb, rekord, szkolenie] = ["opc", "iid", "id"].map(nazwa => jednoPole(formularz, `[name="params[${nazwa}]"]`));
    if ([tryb, rekord, szkolenie].some(pole => pole?.form !== formularz || pole.type !== "hidden") ||
      tryb.value !== "add" || rekord.value !== "" || !szkolenie.value.trim()) return null;
    return { ...terminy, tryb, rekord, szkolenie, identyfikator: szkolenie.value, adres: location.href };
  }

  function czyTenSamTermin(poprzedni, obecny) {
    return obecny && Object.keys(poprzedni).every(klucz => poprzedni[klucz] === obecny[klucz]);
  }

  function dopiszUwagiTerminu(istniejace, przygotowane) {
    const wiersze = new Set(istniejace.split(/\r?\n/).map(wiersz => wiersz.trim()));
    const nowe = przygotowane.split(/\n\s*\n/).map(akapit => akapit.split("\n").filter(wiersz => {
      const klucz = wiersz.trim();
      if (!klucz || wiersze.has(klucz)) return false;
      wiersze.add(klucz);
      return true;
    }).join("\n")).filter(Boolean).join("\n\n");
    if (!nowe) return istniejace;
    return istniejace ? `${istniejace}${istniejace.endsWith("\n\n") ? "" : istniejace.endsWith("\n") ? "\n" : "\n\n"}${nowe}` : nowe;
  }

  function formatujPoczatek(termin, data) {
    let wartosc;
    const odbierz = zdarzenie => {
      if (zdarzenie.target === termin.formularz && typeof zdarzenie.detail === "string" &&
          /^\d{1,4}[.\/-]\d{1,2}[.\/-]\d{1,4}$/.test(zdarzenie.detail)) wartosc = zdarzenie.detail;
    };
    termin.formularz.addEventListener("asystent-termin-format", odbierz);
    try { termin.formularz.dispatchEvent(new CustomEvent("asystent-termin-sprawdz-date", { detail: data, bubbles: true })); }
    finally { termin.formularz.removeEventListener("asystent-termin-format", odbierz); }
    return wartosc;
  }

  function przygotujUzupelnienieTerminu(dane) {
    const termin = rozpoznajNowyTermin();
    if (!termin) throw new Error("Otwórz formularz dodawania terminu wybranego szkolenia w CRM.");
    const { znajdzPola, ocenPole, przygotujWartosc, normalizujWartosc } = globalThis.AsystentCRM;
    const data = normalizujWartosc(dane.data, "data");
    const operacje = [], komunikaty = [];
    const pola = znajdzPola().filter(opis => opis.pole.form === termin.formularz);
    const zakres = [termin.poleOd.value, termin.poleDo.value];

    function zaplanuj(etykieta, pole, wartosc) {
      if (!pole || pole.matches(":disabled")) { komunikaty.push(`${etykieta}: brak jednoznacznego dostępnego pola.`); return; }
      if (pole.value === wartosc) return;
      if (pole.maxLength >= 0 && wartosc.length > pole.maxLength) {
        komunikaty.push(`${etykieta}: wartość przekracza dopuszczalną długość.`);
        return;
      }
      const opisPrzed = pole.tagName === "SELECT" ? pole.options[pole.selectedIndex]?.textContent.trim() : pole.value;
      try { operacje.push({ etykieta, pole, przed: pole.value, opisPrzed, po: przygotujWartosc(pole, wartosc) }); }
      catch (blad) { komunikaty.push(`${etykieta}: ${blad.message}`); }
    }

    function rozpoznaj(etykiety, pasuje) {
      const zgodne = pola.filter(opis => opis.opis.length && ocenPole(opis, etykiety) === 100);
      return zgodne.length === 1 && pasuje(zgodne[0].pole) ? zgodne[0].pole : null;
    }

    if (zakres[0]) komunikaty.push("Termin od: zachowano dotychczasową wartość.");
    else {
      const poczatek = formatujPoczatek(termin, data);
      if (poczatek) zaplanuj("Termin od", termin.poleOd, poczatek);
      else komunikaty.push("Termin od: otwórz kalendarz CRM i ponów sprawdzenie lub wpisz datę ręcznie. Sprawdź też zgodność z Terminem do.");
    }
    komunikaty.push("Termin do: sprawdź i w razie potrzeby ustaw ręcznie.");

    if (dane.miasto) {
      const miasto = rozpoznaj(["Miejscowość", "Miasto", "Miasto szkolenia"], pole => pole.tagName === "INPUT" && pole.type === "text" &&
        !pole.matches('[list], [aria-autocomplete], [role="combobox"], .ui-autocomplete-input'));
      if (!dane.zastap && miasto?.value && miasto.value !== dane.miasto) komunikaty.push("Miejscowość: zachowano dotychczasową wartość.");
      else zaplanuj("Miejscowość", miasto, dane.miasto);
    }

    const typ = rozpoznaj(["Typ szkolenia"], pole => pole.tagName === "SELECT" && !pole.multiple);
    const opcje = typ ? [...typ.options].filter(opcja => !opcja.matches(":disabled") && opcja.value &&
      opcja.textContent.trim().toLocaleLowerCase("pl") === dane.typ.trim().toLocaleLowerCase("pl")) : [];
    if (opcje.length !== 1 || [...typ.options].filter(opcja => opcja.value === opcje[0].value).length !== 1) {
      komunikaty.push("Typ szkolenia: brak jednoznacznej opcji w dostępnym polu.");
    } else if (!dane.zastap && typ.value && typ.value !== opcje[0].value) komunikaty.push("Typ szkolenia: zachowano dotychczasowy wybór.");
    else zaplanuj("Typ szkolenia", typ, opcje[0].value);

    const uwagi = rozpoznaj(["Uwagi"], pole => pole.tagName === "TEXTAREA");
    zaplanuj("Uwagi", uwagi, dopiszUwagiTerminu(uwagi?.value ?? "", dane.uwagi));
    if (!czyTenSamTermin(termin, rozpoznajNowyTermin()) || termin.poleOd.value !== zakres[0] || termin.poleDo.value !== zakres[1]) {
      throw new Error("Formularz lub daty zmieniły się. Sprawdź pola ponownie.");
    }
    return { termin, zakres, operacje, komunikaty, dane };
  }

  function uzupelnijTermin(plan) {
    const zgodne = (pierwsza, druga) => druga && Object.keys(pierwsza).every(klucz => pierwsza[klucz] === druga[klucz]);
    const oczekiwane = new Map([[plan.termin.poleOd, plan.zakres[0]], [plan.termin.poleDo, plan.zakres[1]],
      ...plan.operacje.map(({ pole, przed }) => [pole, przed])]);
    function sprawdz() {
      if (!czyTenSamTermin(plan.termin, rozpoznajNowyTermin()) ||
          [...oczekiwane].some(([pole, wartosc]) => pole.form !== plan.termin.formularz || pole.value !== wartosc)) {
        throw new Error("Przerwano uzupełnianie, ponieważ CRM zmienił formularz lub jego wartości. Sprawdź dotychczasowe zmiany.");
      }
    }
    for (const [indeks, { pole, po }] of plan.operacje.entries()) {
      sprawdz();
      const { operacje } = przygotujUzupelnienieTerminu(plan.dane);
      const pozostale = plan.operacje.slice(indeks);
      if (pozostale.length !== operacje.length || !pozostale.every((operacja, pozycja) => zgodne(operacja, operacje[pozycja]))) {
        throw new Error("Pola lub dostępne opcje zmieniły się. Sprawdź dotychczasowe zmiany i przygotuj podgląd ponownie.");
      }
      sprawdz();
      oczekiwane.set(pole, po);
      globalThis.AsystentCRM.wpiszWartosc(pole, po, sprawdz);
    }
    return plan.operacje.length;
  }

  const funkcje = { znajdzTerminy, rozpoznajNowyTermin, dopiszUwagiTerminu, przygotujUzupelnienieTerminu, uzupelnijTermin };
  globalThis.AsystentFormularzTerminu = funkcje;
  if (typeof module !== "undefined") module.exports = funkcje;
})();
