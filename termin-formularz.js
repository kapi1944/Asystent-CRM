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

  function formatujDate(termin, data, dane = null) {
    let wartosc;
    const odbierz = zdarzenie => {
      if (zdarzenie.target === termin.formularz && typeof zdarzenie.detail === "string" &&
          /^\d{1,4}[.\/-]\d{1,2}[.\/-]\d{1,4}$/.test(zdarzenie.detail)) wartosc = zdarzenie.detail;
    };
    termin.formularz.addEventListener("asystent-termin-format", odbierz);
    const szczegoly = dane ? JSON.stringify({ data, ...dane }) : data;
    try { termin.formularz.dispatchEvent(new CustomEvent("asystent-termin-sprawdz-date", { detail: szczegoly, bubbles: true })); }
    finally { termin.formularz.removeEventListener("asystent-termin-format", odbierz); }
    return wartosc;
  }

  const odczytajPole = pole => pole.multiple ? JSON.stringify([...pole.selectedOptions].map(opcja => opcja.value)) : pole.value;
  const dostepnaOpcja = opcja => opcja.value && opcja.value !== "0" && !opcja.matches(":disabled");

  function poleTrenera(termin) {
    const pole = jednoPole(termin.formularz, 'select[name="params[tren][]"]');
    return pole?.form === termin.formularz && !pole.matches(":disabled") ? pole : null;
  }

  function odczytajTrenerow() {
    const termin = rozpoznajNowyTermin();
    const pole = termin && poleTrenera(termin);
    if (!pole) return undefined;
    return [...pole.options].filter(dostepnaOpcja).map(opcja => ({ identyfikator: opcja.value, nazwa: opcja.textContent.trim() }));
  }

  const normalizujOsrodek = tekst => tekst.normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase("pl");
  const nazwaOpcji = opcja => opcja.label.trim();

  function opcjaZastepcza(opcja) {
    const nazwa = normalizujOsrodek(nazwaOpcji(opcja)).replace(/^[-–—\s]+|[-–—\s]+$/g, "");
    return !nazwa || /^(brak|wybierz(?: (?:ośrodek|miejscowość|lokalizację|z listy))?)$/.test(nazwa);
  }

  function poleOsrodka(termin, pola = globalThis.AsystentCRM.znajdzPola()) {
    const { ocenPole, widoczny } = globalThis.AsystentCRM;
    const zgodne = etykiety => pola.filter(opis => opis.pole.form === termin.formularz && ocenPole(opis, etykiety) === 100).map(opis => opis.pole);
    const kontrakt = jednoPole(termin.formularz, 'select[name="params[os]"]');
    const widocznyKontrakt = kontrakt && (widoczny(kontrakt) ||
      (kontrakt.nextElementSibling?.matches(".chosen-container") && widoczny(kontrakt.nextElementSibling)));
    const glowne = new Set([...zgodne(["Ośrodek"]), ...(widocznyKontrakt ? [kontrakt] : [])]);
    const kandydaci = glowne.size ? [...glowne] : zgodne(["Miejscowość", "Miasto", "Miasto szkolenia", "Lokalizacja"]);
    if (kandydaci.length !== 1) return null;
    const [pole] = kandydaci;
    if (pole.form !== termin.formularz || pole.matches(":disabled")) return null;
    if (pole.tagName === "SELECT") return pole.multiple ? null : pole;
    return pole.tagName === "INPUT" && pole.type === "text" &&
      !pole.closest('[list], [aria-autocomplete], [role="combobox"], .ui-autocomplete-input') ? pole : null;
  }

  function dopasujOsrodek(pole, miasto) {
    if (!pole) return { komunikat: "Ośrodek: brak jednoznacznego dostępnego pola. Sprawdź formularz CRM." };
    const szukane = normalizujOsrodek(miasto);
    if (pole.tagName !== "SELECT") return { wartosc: pole.value && normalizujOsrodek(pole.value) === szukane ? pole.value : miasto,
      obecna: pole.value };
    const opcje = [...pole.options];
    const wybrana = pole.selectedOptions[0];
    const obecna = wybrana && !opcjaZastepcza(wybrana) ? nazwaOpcji(wybrana) : "";
    const dostepne = opcje.filter(opcja => !opcja.matches(":disabled") && !opcja.hidden && !opcjaZastepcza(opcja));
    let pasujace = dostepne.filter(opcja => nazwaOpcji(opcja) === miasto);
    if (!pasujace.length) pasujace = dostepne.filter(opcja => normalizujOsrodek(nazwaOpcji(opcja)) === szukane);
    if (!pasujace.length) pasujace = dostepne.filter(opcja => {
      const tekst = normalizujOsrodek(nazwaOpcji(opcja));
      const czesci = tekst.split(/\s*[,–—]\s*|\s+-\s+/);
      return (czesci.length > 1 && [czesci[0], czesci.at(-1)].includes(szukane)) ||
        /\(([^()]+)\)$/.exec(tekst)?.[1]?.trim() === szukane;
    });
    const [opcja] = pasujace;
    if (pasujace.length === 1 && opcje.filter(kandydat => kandydat.value === opcja.value).length === 1) {
      return { opcja, wartosc: opcja.value, obecna };
    }
    const komunikat = pasujace.length > 1 ?
      "Ośrodek: kilka pasujących opcji (" + pasujace.map(nazwaOpcji).join(", ") + ")." :
      pasujace.length ? "Ośrodek: dostępne opcje mają niejednoznaczne wartości." :
        "Ośrodek: brak zgodnej opcji dla „" + miasto + "”.";
    return { obecna, komunikat, zgodnyWybor: pasujace.length > 1 && pasujace.includes(wybrana) &&
      opcje.filter(kandydat => kandydat.value === wybrana.value).length === 1 };
  }

  function odswiezWyborTerminu(pole, sprawdz) {
    if (pole.tagName !== "SELECT") return;
    pole.dispatchEvent(new CustomEvent("asystent-termin-odswiez-wybor", { bubbles: true }));
    sprawdz();
  }

  function przygotujUzupelnienieTerminu(dane) {
    const termin = rozpoznajNowyTermin();
    if (!termin) throw new Error("Otwórz formularz dodawania terminu wybranego szkolenia w CRM.");
    if (dane.proces && termin.identyfikator !== dane.identyfikatorSzkolenia) {
      throw new Error("Ten formularz dotyczy innego szkolenia. Otwórz termin przypisanego tytułu.");
    }
    const { znajdzPola, ocenPole, przygotujWartosc, normalizujWartosc, zrodloDopasowan } = globalThis.AsystentCRM;
    const data = normalizujWartosc(dane.data, "data");
    const operacje = [], komunikaty = [], informacje = [];
    const blokady = dane.proces ? komunikaty : [];
    const pola = znajdzPola().filter(opis => opis.pole.form === termin.formularz);
    const zakres = [termin.poleOd.value, termin.poleDo.value];

    function zaplanuj(etykieta, pole, wartosc, opcja = null, ustaw = null) {
      if (!pole || pole.matches(":disabled")) { komunikaty.push(`${etykieta}: brak jednoznacznego dostępnego pola.`); return; }
      const przed = odczytajPole(pole);
      if (przed === (pole.multiple ? JSON.stringify([wartosc]) : wartosc)) return;
      if (pole.maxLength >= 0 && wartosc.length > pole.maxLength) {
        komunikaty.push(`${etykieta}: wartość przekracza dopuszczalną długość.`);
        return;
      }
      const opisPrzed = pole.tagName === "SELECT" ? [...pole.selectedOptions].map(wybrana => wybrana.textContent.trim()).join(", ") : pole.value;
      try {
        const po = ustaw ? wartosc : opcja ? opcja.value : przygotujWartosc(pole, wartosc);
        operacje.push({ etykieta, pole, przed, opisPrzed, opisPo: opcja ? nazwaOpcji(opcja) : undefined, po, ustaw });
      }
      catch (blad) { komunikaty.push(`${etykieta}: ${blad.message}`); }
    }

    function rozpoznaj(etykiety, pasuje) {
      const zgodne = pola.filter(opis => opis.opis.length && ocenPole(opis, etykiety) === 100);
      return zgodne.length === 1 && pasuje(zgodne[0].pole) ? zgodne[0].pole : null;
    }

    if (dane.proces) {
      const koniec = dane.dataDo ? normalizujWartosc(dane.dataDo, "data") : null;
      if (!koniec) komunikaty.push("Termin do: wskaż datę zakończenia w podglądzie.");
      else if (koniec < data) throw new Error("Koniec terminu jest przed jego początkiem.");
      else {
        const od = formatujDate(termin, data, { pole: "od", poczatek: data, koniec });
        const doDnia = formatujDate(termin, koniec, { pole: "do", poczatek: data, koniec });
        if (!od || !doDnia) komunikaty.push("Daty: otwórz oba kalendarze CRM i przygotuj podgląd ponownie.");
        else {
          // Zmiana końca jako pierwszego chroni zakres przesuwany w przyszłość.
          let zacznijOdKonca = false;
          try { zacznijOdKonca = !!zakres[1] && data > normalizujWartosc(zakres[1], "data"); } catch { /* Nierozpoznany bieżący format. */ }
          const kroki = [["Termin od", termin.poleOd, od], ["Termin do", termin.poleDo, doDnia]];
          for (const [etykieta, pole, wartosc] of zacznijOdKonca ? kroki.reverse() : kroki) zaplanuj(etykieta, pole, wartosc);
        }
      }
    } else {
      if (zakres[0]) komunikaty.push("Termin od: zachowano dotychczasową wartość.");
      else {
        const poczatek = formatujDate(termin, data);
        if (poczatek) zaplanuj("Termin od", termin.poleOd, poczatek);
        else komunikaty.push("Termin od: otwórz kalendarz CRM i ponów sprawdzenie lub wpisz datę ręcznie. Sprawdź też zgodność z Terminem do.");
      }
      komunikaty.push("Termin do: sprawdź i w razie potrzeby ustaw ręcznie.");
    }

    function przypiszRekord(etykieta, pole, identyfikator) {
      if (!identyfikator) { komunikaty.push(`${etykieta}: potwierdź rekord w dopasowaniach CRM.`); return; }
      const opcje = pole?.form === termin.formularz && pole.tagName === "SELECT" && !pole.matches(":disabled") ?
        [...pole.options].filter(opcja => opcja.value === identyfikator) : [];
      if (opcje.length !== 1 || !dostepnaOpcja(opcje[0])) {
        komunikaty.push(`${etykieta}: brak potwierdzonej opcji o wybranym ID w formularzu.`);
        return;
      }
      const wybrane = [...pole.selectedOptions].filter(dostepnaOpcja);
      if (!dane.zastap && wybrane.some(opcja => opcja.value !== identyfikator)) {
        komunikaty.push(`${etykieta}: dotychczasowy wybór różni się od potwierdzonego rekordu.`);
      } else zaplanuj(etykieta, pole, identyfikator, opcje[0]);
    }

    if (dane.proces) {
      const klient = zrodloDopasowan?.poleKlienta?.(termin);
      const ustawKlienta = zrodloDopasowan?.ustawKlienta;
      if (dane.identyfikatorKlienta && klient?.form === termin.formularz && klient.matches('input[type="hidden"][name]:enabled') &&
          typeof ustawKlienta === "function") {
        if (!dane.zastap && klient.value && klient.value !== "0" && klient.value !== dane.identyfikatorKlienta) {
          komunikaty.push("Klient: dotychczasowy wybór różni się od potwierdzonego rekordu.");
        } else zaplanuj("Klient", klient, dane.identyfikatorKlienta, null, ustawKlienta);
      } else przypiszRekord("Klient", klient, dane.identyfikatorKlienta);
      przypiszRekord("Trener", poleTrenera(termin), dane.identyfikatorTrenera);
      if (!dane.miasto) komunikaty.push("Miejscowość: uzupełnij w podglądzie.");
    }

    if (dane.miasto) {
      const pole = poleOsrodka(termin, pola);
      const { opcja, wartosc, obecna, komunikat, zgodnyWybor } = dopasujOsrodek(pole, dane.miasto);
      const zachowano = obecna ? ` Zachowano dotychczasowy wybór „${obecna}”.` : "";
      if (zgodnyWybor) informacje.push(komunikat + zachowano);
      else if (komunikat) komunikaty.push(komunikat + zachowano + (pole?.tagName === "SELECT" ? " Wybierz w CRM i sprawdź ponownie." : ""));
      else if (!dane.zastap && obecna && pole.value !== wartosc) {
        komunikaty.push(`Ośrodek: wybrano „${obecna}”, a dane wskazują „${dane.miasto}”. Zachowano dotychczasową wartość.`);
      } else zaplanuj("Ośrodek", pole, wartosc, opcja);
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
    return { termin, zakres, operacje, komunikaty: [...komunikaty, ...informacje], blokady, dane };
  }

  function uzupelnijTermin(plan) {
    const zgodne = (pierwsza, druga) => druga && Object.keys(pierwsza).every(klucz => pierwsza[klucz] === druga[klucz]);
    const oczekiwane = new Map([[plan.termin.poleOd, plan.zakres[0]], [plan.termin.poleDo, plan.zakres[1]],
      ...plan.operacje.map(({ pole, przed }) => [pole, przed])]);
    function sprawdz() {
      if (!czyTenSamTermin(plan.termin, rozpoznajNowyTermin()) ||
          [...oczekiwane].some(([pole, wartosc]) => pole.form !== plan.termin.formularz || odczytajPole(pole) !== wartosc)) {
        throw new Error("Przerwano uzupełnianie, ponieważ CRM zmienił formularz lub jego wartości. Sprawdź dotychczasowe zmiany.");
      }
    }
    for (const [indeks, { pole, po, ustaw }] of plan.operacje.entries()) {
      sprawdz();
      const { operacje } = przygotujUzupelnienieTerminu(plan.dane);
      const pozostale = plan.operacje.slice(indeks);
      if (pozostale.length !== operacje.length || !pozostale.every((operacja, pozycja) => zgodne(operacja, operacje[pozycja]))) {
        throw new Error("Pola lub dostępne opcje zmieniły się. Sprawdź dotychczasowe zmiany i przygotuj podgląd ponownie.");
      }
      sprawdz();
      oczekiwane.set(pole, pole.multiple ? JSON.stringify([po]) : po);
      if (ustaw) { ustaw(plan.termin, po); sprawdz(); }
      else globalThis.AsystentCRM.wpiszWartosc(pole, po, sprawdz);
      odswiezWyborTerminu(pole, sprawdz);
    }
    return plan.operacje.length;
  }

  const funkcje = { znajdzTerminy, rozpoznajNowyTermin, czyTenSamTermin, odczytajTrenerow, dopiszUwagiTerminu, poleOsrodka, dopasujOsrodek,
    odswiezWyborTerminu, przygotujUzupelnienieTerminu, uzupelnijTermin };
  globalThis.AsystentFormularzTerminu = funkcje;
  if (typeof module !== "undefined") module.exports = funkcje;
})();
