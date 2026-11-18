(() => {
  "use strict";
  const { normalizujTekst, parsujListe } = globalThis.AsystentCRM;

  function widoczny(element) {
    return element.isConnected && !element.closest('[hidden], [aria-hidden="true"]') && element.getClientRects().length > 0;
  }

  function odczytajKomorke(komorka) {
    const pola = [...komorka.querySelectorAll("input, textarea, select")].filter(pole => !["hidden", "checkbox", "radio", "button", "submit"].includes(pole.type));
    if (pola.length > 1) throw new Error("Komórka zawiera kilka pól. Nie można jednoznacznie odczytać nazwiska.");
    if (pola.length) return pola[0].value.trim();
    const kopia = komorka.cloneNode(true);
    kopia.querySelectorAll('button,input,select,textarea,script,style,table,[hidden],[aria-hidden="true"],[role="button"]').forEach(element => element.remove());
    return kopia.textContent.trim();
  }

  function zbudujSiatke(wiersze) {
    const siatka = new Map();
    for (const sekcja of new Set(wiersze.map(wiersz => wiersz.parentElement))) {
      const grupa = wiersze.filter(wiersz => wiersz.parentElement === sekcja);
      const pola = grupa.map(() => []);
      grupa.forEach((wiersz, indeks) => {
        let kolumna = 0;
        for (const komorka of wiersz.cells) {
          while (pola[indeks][kolumna]) kolumna++;
          const wysokosc = komorka.rowSpan === 0 ? grupa.length - indeks : komorka.rowSpan;
          for (let pion = indeks; pion < Math.min(grupa.length, indeks + wysokosc); pion++) {
            for (let poziom = kolumna; poziom < kolumna + komorka.colSpan; poziom++) {
              if (pola[pion][poziom]) throw new Error("Nakładające się komórki w logicznej siatce tabeli.");
              pola[pion][poziom] = komorka;
            }
          }
          kolumna += komorka.colSpan;
        }
        siatka.set(wiersz, pola[indeks]);
      });
    }
    return siatka;
  }

  function znajdzTabele() {
    return [...document.querySelectorAll("table")].filter(widoczny).map(tabela => {
      const wszystkie = [...tabela.rows].filter(wiersz => wiersz.closest("table") === tabela);
      const wiersze = wszystkie.filter(widoczny);
      const pierwszy = wiersze[0];
      const etykiety = pierwszy ? [...pierwszy.cells].map(komorka => normalizujNaglowek(komorka.textContent)) : [];
      const naglowek = wiersze.find(wiersz => wiersz.closest("thead")) ?? (pierwszy?.querySelector("th") ||
        etykiety.includes("imię") && etykiety.includes("nazwisko") && !pierwszy.querySelector("input,select,textarea") ? pierwszy : null);
      let siatka;
      let bladSiatki = "";
      try { siatka = zbudujSiatke(wszystkie); } catch (blad) { siatka = new Map(); bladSiatki = blad.message; }
      const naglowki = wiersze.filter(wiersz => wiersz.closest("thead"));
      const koniecNaglowkaTD = wiersze.findIndex(wiersz => !wiersz.querySelector("input,select,textarea") &&
        ["imię", "nazwisko"].every(nazwa => [...wiersz.cells].some(komorka => normalizujNaglowek(komorka.textContent) === nazwa)));
      if (!naglowki.length && koniecNaglowkaTD >= 0 && wiersze.slice(0, koniecNaglowkaTD).every(wiersz =>
        [...wiersz.cells].every(komorka => komorka.tagName === "TH" || komorka.colSpan > 1 || !komorka.textContent.trim()))) {
        naglowki.push(...wiersze.slice(0, koniecNaglowkaTD + 1));
      }
      if (!naglowki.length && naglowek) {
        for (const wiersz of wiersze) {
          if (wiersz !== naglowek && ![...wiersz.cells].every(komorka => komorka.tagName === "TH") &&
            ![...wiersz.cells].some(komorka => ["imię", "nazwisko"].includes(normalizujNaglowek(komorka.textContent)))) break;
          naglowki.push(wiersz);
        }
      }
      const szerokosc = Math.max(0, ...wiersze.map(wiersz => siatka.get(wiersz)?.length || wiersz.cells.length));
      const kolumny = Array.from({ length: szerokosc }, (_, indeks) => {
        const komorki = naglowki.map(wiersz => siatka.get(wiersz)?.[indeks]).filter(komorka => komorka &&
          !/^(kopiuj|import z pliku|dodaj|usuń)$/i.test(komorka.textContent.trim()));
        return [...komorki].reverse().find(komorka => komorka.textContent.trim())?.textContent.trim() || `Kolumna ${indeks + 1}`;
      });
      const dane = wiersze.filter(wiersz => !naglowki.includes(wiersz) && !wiersz.closest("thead, tfoot"));
      const mapowanie = Object.fromEntries(["imię", "nazwisko"].map(nazwa => {
        const indeksy = kolumny.flatMap((tekst, indeks) => normalizujNaglowek(tekst) === nazwa ? [indeks] : []);
        return [nazwa, indeksy.length === 1 ? indeksy[0] : -1];
      }));
      const kontekst = [...document.querySelectorAll('h1,h2,h3,legend,caption,[role="tab"][aria-selected="true"]')]
        .some(element => widoczny(element) && /uczestnic|uczestnik/i.test(element.textContent));
      const charakterystyczne = kolumny.map(normalizujNaglowek).filter(nazwa => ["hotel", "firma / odbiorca", "stan", "kier", "mat", "kontakt", "status"].includes(nazwa)).length;
      const uczestnicy = mapowanie["imię"] >= 0 && mapowanie.nazwisko >= 0 && (kontekst || charakterystyczne >= 2);
      const sygnatura = JSON.stringify([tabela.id, kolumny.map(normalizujNaglowek)]);
      return { tabela, naglowek, kolumny, wiersze: dane, siatka, bladSiatki, mapowanie, uczestnicy, sygnatura };
    }).filter(opis => opis.kolumny.length > 0);
  }

  function normalizujNaglowek(tekst) {
    return normalizujTekst(tekst).replace(/^\*+\s*/, "").replace(/\s*[:.]$/, "").trim();
  }

  function rozpoznajTabeleDodajWielu(tabele = znajdzTabele()) {
    const pasujace = tabele.filter(opis => {
      const formularz = opis.tabela.closest("form");
      const kontekst = location.pathname.endsWith("/klient_os_adm_all.php") ||
        [...(formularz?.querySelectorAll("h1,h2,legend") || [])].some(naglowek => normalizujTekst(naglowek.textContent) === "dodaj wielu");
      const kolumny = opis.kolumny.map(normalizujNaglowek);
      const polaCharakterystyczne = ["stanowisko", "kierownik", "telefon 1", "telefon 2", "e-mail", "wiersze"];
      const strukturaFormularza = polaCharakterystyczne.filter(nazwa => kolumny.includes(nazwa)).length >= 3 &&
        ["imię", "nazwisko"].every(nazwa => opis.wiersze.some(wiersz => {
          const komorka = wiersz.cells[kolumny.indexOf(nazwa)];
          const pola = [...(komorka?.querySelectorAll("input,textarea,select") || [])]
            .filter(pole => widoczny(pole) && !["hidden", "checkbox", "radio", "button", "submit"].includes(pole.type));
          return pola.length === 1;
        }));
      return formularz && (kontekst || strukturaFormularza) && kolumny.filter(nazwa => nazwa === "imię").length === 1 &&
        kolumny.filter(nazwa => nazwa === "nazwisko").length === 1;
    });
    return pasujace.length === 1 ? pasujace[0] : null;
  }

  function rozpoznajPrzyciskDodaj(tabela) {
    const formularz = tabela?.closest("form");
    if (!formularz) return null;
    const przyciski = [...formularz.querySelectorAll('a.add[title="Dodaj wiersz"],button[type="button"],input[type="button"]')]
      .filter(przycisk => widoczny(przycisk) && !przycisk.disabled &&
        (!przycisk.closest("table") || przycisk.closest("table") === tabela) &&
        (przycisk.matches('a.add[title="Dodaj wiersz"]') || normalizujTekst(przycisk.textContent || przycisk.value) === "dodaj"));
    return przyciski.length === 1 ? przyciski[0] : null;
  }

  function odczytajUczestnikow(opis, kolumnaNazwy, kolumnaNazwiska = -1, pozwolPusta = false) {
    if (!widoczny(opis.tabela)) throw new Error("Wybrana tabela nie jest już dostępna. Wybierz ją ponownie.");
    if (opis.bladSiatki) throw new Error(opis.bladSiatki);
    const siatka = opis.siatka || zbudujSiatke([...opis.tabela.rows]);
    const polaDodatkowe = { firma: ["firma / odbiorca", "firma", "odbiorca"], hotel: ["hotel"], stanowisko: ["stan", "stanowisko"],
      kierownik: ["kier", "kierownik"], materialy: ["mat", "materiały"], kontakt: ["kontakt"], status: ["status"] };
    const mapowanieDodatkowe = Object.entries(polaDodatkowe).flatMap(([pole, nazwy]) => {
      const indeksy = opis.kolumny.flatMap((tekst, numer) => nazwy.includes(normalizujNaglowek(tekst)) ? [numer] : []);
      return indeksy.length === 1 ? [[pole, indeksy[0]]] : [];
    });
    const wymagajMapowania = komunikat => { const blad = new Error(komunikat); blad.wymagaMapowania = true; throw blad; };
    if (!Number.isInteger(kolumnaNazwy) || kolumnaNazwy < 0 || kolumnaNazwy === kolumnaNazwiska) wymagajMapowania("Wskaż różne logiczne kolumny imienia i nazwiska.");
    const osoby = [];
    opis.wiersze.forEach((wiersz, indeks) => {
      if (!widoczny(wiersz) || wiersz.closest("tfoot,thead") || wiersz.querySelector('nav,[role="navigation"]')) return;
      const komorki = siatka.get(wiersz) || [];
      if (wiersz.cells.length === 1 && wiersz.cells[0].colSpan >= opis.kolumny.length &&
        /^(razem|suma|łącznie|brak uczestników|brak danych|nie znaleziono)(\s|:|$)/i.test(wiersz.textContent.trim())) return;
      if (!komorki[kolumnaNazwy] || (kolumnaNazwiska >= 0 && !komorki[kolumnaNazwiska])) wymagajMapowania(`Wiersz ${indeks + 1}: brak komórki w wybranej kolumnie logicznej.`);
      const komorkaImienia = komorki[kolumnaNazwy];
      const komorkaNazwiska = komorki[kolumnaNazwiska];
      if (komorkaImienia.colSpan > 1 || (kolumnaNazwiska >= 0 && komorkaNazwiska.colSpan > 1)) wymagajMapowania(`Wiersz ${indeks + 1}: komórka danych osoby obejmuje kilka kolumn.`);
      if (komorkaImienia.parentElement !== wiersz || (kolumnaNazwiska >= 0 && komorkaNazwiska.parentElement !== wiersz)) wymagajMapowania(`Wiersz ${indeks + 1}: imię lub nazwisko jest współdzielone przez kilka wierszy.`);
      if (normalizujNaglowek(komorkaImienia.textContent) === "imię" && normalizujNaglowek(komorkaNazwiska?.textContent || "") === "nazwisko") return;
      const imie = komorkaImienia.querySelector("input")?.value ?? komorkaImienia.textContent.trim();
      const nazwisko = komorkaNazwiska?.querySelector("input")?.value ?? komorkaNazwiska?.textContent;
      if (globalThis.AsystentCRM.rodzajUczestnika(imie, nazwisko) === "pusty-uczestnik") return;
      const nazwa = [odczytajKomorke(komorkaImienia), kolumnaNazwiska >= 0 ? odczytajKomorke(komorkaNazwiska) : ""].join(" ").trim();
      if (!nazwa) return;
      const wynik = parsujListe(nazwa);
      if (wynik.bledy.length || wynik.osoby.length !== 1) throw new Error(`Wiersz CRM ${indeks + 1}: nie udało się jednoznacznie odczytać imienia i nazwiska. Sprawdź kolumny.`);
      const daneCRM = Object.fromEntries(mapowanieDodatkowe.flatMap(([pole, numer]) => {
        const komorka = komorki[numer];
        if (!komorka) return [];
        const kontrolki = [...komorka.querySelectorAll("input,textarea,select")].filter(kontrolka => kontrolka.type !== "hidden");
        const kontrolka = kontrolki.length === 1 ? kontrolki[0] : null;
        return [[pole, kontrolka ? kontrolka.type === "checkbox" ? kontrolka.checked : kontrolka.value : komorka.textContent.trim()]];
      }));
      osoby.push({ ...wynik.osoby[0], ...(kolumnaNazwiska >= 0 ? {
        firstName: globalThis.AsystentCRM.normalizujNazwe(odczytajKomorke(komorkaImienia)), lastName: globalThis.AsystentCRM.normalizujNazwe(odczytajKomorke(komorkaNazwiska)),
        orientacja: "FIRST_LAST", kolejnoscPotwierdzona: true
      } : {}), daneCRM, element: wiersz });
    });
    if (!osoby.length && !pozwolPusta) throw new Error("Wybrana tabela nie zawiera rozpoznawalnych uczestników.");
    if (osoby.length > 500) throw new Error("Limit bezpieczeństwa: 500 uczestników.");
    return osoby;
  }

  function opiszPole(pole) {
    const etykiety = [...(pole.labels ?? [])].map(etykieta => {
      if (!etykieta.contains(pole)) return etykieta.textContent.trim();
      const kopia = etykieta.cloneNode(true);
      kopia.querySelectorAll("input, select, textarea, button").forEach(kontrolka => kontrolka.remove());
      return kopia.textContent.trim();
    });
    const wskazane = (pole.getAttribute("aria-labelledby") ?? "").split(/\s+/).filter(Boolean).map(identyfikator => document.getElementById(identyfikator)?.textContent.trim() ?? "");
    const opis = [...etykiety, ...wskazane, pole.getAttribute("aria-label") ?? ""].filter(Boolean);
    const kontener = pole.parentElement;
    const tekstKontenera = kontener && kontener.querySelectorAll("input, textarea, select").length === 1 ? kontener.textContent.trim().slice(0, 150) : "";
    return { pole, opis, identyfikator: pole.id, nazwa: pole.name, tekstKontenera,
      etykieta: opis.join(" / ") || pole.name || pole.id || tekstKontenera || `${pole.tagName.toLowerCase()} (${pole.type || "tekst"})` };
  }

  function znajdzPola() {
    return [...document.querySelectorAll("input, textarea, select")].filter(pole => widoczny(pole) && !pole.disabled && !pole.readOnly &&
      !["hidden", "password", "file", "button", "submit", "reset", "image"].includes(pole.type)).map(opiszPole);
  }

  function ocenPole(opis, okreslenia) {
    const oczysc = tekst => normalizujTekst(tekst).replace(/[\s:*]+$/g, "");
    const pasuje = tekst => okreslenia.some(okreslenie => oczysc(tekst) === oczysc(okreslenie));
    if (opis.opis.some(pasuje)) return 100;
    if (pasuje(opis.identyfikator) || pasuje(opis.nazwa)) return 80;
    if (pasuje(opis.tekstKontenera)) return 60;
    return 0;
  }

  function przygotujWartosc(pole, wartosc, pustyEmail = false) {
    if (!widoczny(pole) || pole.disabled || pole.readOnly) throw new Error("Pole jest już niedostępne.");
    if (pole.type === "checkbox") {
      if (!["Tak", "Nie"].includes(wartosc)) throw new Error("Checkbox wymaga wartości Tak/Nie.");
      return wartosc === "Tak";
    }
    if (pole.type === "radio") {
      const etykiety = [...(pole.labels ?? [])].map(etykieta => normalizujTekst(etykieta.textContent));
      if (normalizujTekst(pole.value) !== normalizujTekst(wartosc) && !etykiety.includes(normalizujTekst(wartosc))) throw new Error("Wartość nie odpowiada wybranej opcji radio.");
      return true;
    }
    if (pole.tagName === "SELECT") {
      const opcje = [...pole.options].filter(opcja => !opcja.disabled && (normalizujTekst(opcja.textContent) === normalizujTekst(wartosc) || normalizujTekst(opcja.value) === normalizujTekst(wartosc)));
      if (opcje.length !== 1) throw new Error("Brak jednoznacznej opcji na liście wyboru.");
      return opcje[0].value;
    }
    const probne = pole.cloneNode(false);
    if (pustyEmail && wartosc === "") probne.required = false;
    probne.value = wartosc;
    if (probne.value !== wartosc || !probne.checkValidity()) throw new Error("Wartość nie spełnia formatu lub ograniczeń pola.");
    return wartosc;
  }

  function wpiszWartosc(pole, wartosc, sprawdzPoZdarzeniu) {
    const wlasciwosc = ["checkbox", "radio"].includes(pole.type) ? "checked" : "value";
    const prototyp = pole.tagName === "SELECT" ? HTMLSelectElement.prototype : pole.tagName === "TEXTAREA" ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(prototyp, wlasciwosc).set.call(pole, wartosc);
    polaUstawiane.add(pole);
    try {
      // Pola tekstowe Dodaj wielu są odczytywane bezpośrednio przez CRM, bez eventów.
      const poleDodajWielu = pole.type === "text" && location.pathname.endsWith("/klient_os_adm_all.php") &&
        pole.closest("form#forma table#tab_zak") && Object.values(polaDodajWielu).some(selektor => pole.matches(selektor));
      if (!poleDodajWielu) {
        pole.dispatchEvent(new Event("input", { bubbles: true }));
        sprawdzPoZdarzeniu?.();
        pole.dispatchEvent(new Event("change", { bubbles: true }));
        sprawdzPoZdarzeniu?.();
      }
    } finally { polaUstawiane.delete(pole); }
    const komorka = kontenerAutofillu(pole);
    pole.dataset.asystentAuto = "true";
    komorka?.classList.add("asystent-crm-autofill-komorka");
  }

  const polaUstawiane = new WeakSet();
  const kontenerAutofillu = pole => pole.closest("td") || (pole.parentElement?.querySelectorAll("input, textarea, select").length === 1 ? pole.parentElement : pole);
  function usunAutofill(zdarzenie) {
    const pole = zdarzenie.target;
    if (polaUstawiane.has(pole) || !pole.dataset?.asystentAuto) return;
    delete pole.dataset.asystentAuto;
    const komorka = kontenerAutofillu(pole);
    if (!komorka?.querySelector('[data-asystent-auto="true"]')) komorka?.classList.remove("asystent-crm-autofill-komorka");
  }
  document.addEventListener("input", usunAutofill);
  document.addEventListener("change", usunAutofill);

  // Selektory potwierdzone w DOM formularza Dodaj wielu CRM.
  const polaDodajWielu = { firstName: 'input[name="params[imie][]"]', lastName: 'input[name="params[nazwisko][]"]',
    rola: 'input[name="params[sta][]"]', kierownik: 'input[name="params[kie][]"][type="checkbox"]',
    telefon: 'input[name="params[tel1][]"]', telefon2: 'input[name="params[tel2][]"]', email: 'input[name="params[mail][]"]' };
  function formularzDodajWielu() {
    if (!location.pathname.endsWith("/klient_os_adm_all.php")) return null;
    const tabele = [...document.querySelectorAll("form#forma table#tab_zak")].filter(widoczny);
    if (tabele.length !== 1) return null;
    const tabela = tabele[0];
    const wiersze = znajdzTabele().find(opis => opis.tabela === tabela)?.wiersze || [];
    const rekordy = wiersze.map(wiersz => ({ wiersz, pola: Object.fromEntries(Object.entries(polaDodajWielu).map(([nazwa, selektor]) => {
      const pola = wiersz.querySelectorAll(selektor);
      return [nazwa, pola.length === 1 && widoczny(pola[0]) && !pola[0].disabled && !pola[0].readOnly ? pola[0] : null];
    })) }));
    if (!rekordy.length || rekordy.some(rekord => Object.values(rekord.pola).some(pole => !pole))) return null;
    const przyciski = [...tabela.querySelectorAll('a.add[title="Dodaj wiersz"]')].filter(widoczny);
    return { tabela, rekordy, przycisk: przyciski.length === 1 ? przyciski[0] : null };
  }

  function formularzOpcjiPustegoUczestnika() {
    const konteksty = document.querySelectorAll('input[id="page_name_ob"]');
    if (konteksty.length !== 1 || konteksty[0].value !== "szko_term_os_adm") return null;
    const formularze = [...document.querySelectorAll('form[id="forma"][method="post" i]')].filter(formularz => {
      const tryby = formularz.querySelectorAll('input[name="params[opc]"]');
      return widoczny(formularz) && tryby.length === 1 && tryby[0].form === formularz && tryby[0].value === "add";
    });
    return formularze.length === 1 ? formularze[0] : null;
  }

  function uzupelnijOpcjePustegoUczestnika(dane) {
    const formularz = formularzOpcjiPustegoUczestnika();
    if (!formularz) throw new Error("Otwórz formularz dodawania osób do szkolenia.");
    const przypisania = [];
    const pominiete = [];
    function poleNazwane(korzen, selektor, etykieta) {
      const pola = korzen.querySelectorAll(selektor);
      if (pola.length !== 1 || pola[0].form !== formularz || pola[0].matches(":disabled, [readonly]")) {
        throw new Error(`Pole „${etykieta}” jest niedostępne lub niejednoznaczne. Nie wpisano zmian.`);
      }
      return pola[0];
    }
    function dodaj(pole, wartosc, etykieta) {
      if (pole instanceof HTMLSelectElement) {
        const opcje = [...pole.options].filter(opcja => opcja.value === wartosc && !opcja.matches(":disabled"));
        if (pole.multiple || opcje.length !== 1) throw new Error(`Opcja pola „${etykieta}” jest niedostępna. Nie wpisano zmian.`);
      } else {
        try { przygotujWartosc(pole, wartosc); }
        catch { throw new Error(`Sprawdź format pola „${etykieta}”. Nie wpisano zmian.`); }
      }
      przypisania.push({ pole, wartosc, etykieta, poprzednia: pole.value });
    }

    const status = poleNazwane(formularz, 'select[name="params[stat_ku]"]', "Status");
    const zadanyStatus = normalizujTekst(dane.status || "");
    const domyslnyStatus = normalizujTekst("Potwierdzony: O/D/H/F");
    const opcje = [...status.options].filter(opcja => !opcja.matches(":disabled") &&
      (zadanyStatus === normalizujTekst(opcja.textContent) || zadanyStatus === opcja.value));
    if (!zadanyStatus || opcje.length !== 1 ||
        ((zadanyStatus === domyslnyStatus || zadanyStatus === "107") &&
         (opcje[0].value !== "107" || normalizujTekst(opcje[0].textContent) !== domyslnyStatus))) {
      throw new Error("Wybrany status jest niedostępny lub zmienił się słownik CRM. Nie wpisano zmian.");
    }
    dodaj(status, opcje[0].value, "Status");
    for (const [klucz, nazwa, etykieta] of [
      ["emailZglaszajacego", "mail_zg", "E-mail zgłaszającej"],
      ["emailFaktury", "vat_mail", "E-mail do faktury"]
    ]) {
      const pole = poleNazwane(formularz, `input[name="params[${nazwa}]"]`, etykieta);
      const wartosc = String(dane[klucz] ?? "").trim();
      if (!wartosc) { pominiete.push(etykieta); continue; }
      try { globalThis.AsystentCRM.normalizujWartosc(wartosc, "email"); }
      catch { throw new Error(`Sprawdź format pola „${etykieta}”. Nie wpisano zmian.`); }
      dodaj(pole, wartosc, etykieta);
    }

    const usluga = String(dane.usluga ?? "").trim();
    if (normalizujTekst(usluga) !== normalizujTekst("usługa szkoleniowa")) {
      throw new Error("Asystent ma potwierdzone parametry usługi szkoleniowej. Inną usługę wybierz z listy CRM i sprawdź jej parametry. Nie wpisano zmian.");
    }
    const selektorUslugi = 'textarea[name="params[vat_us][]"]';
    const polaUslug = [...formularz.querySelectorAll(selektorUslugi)].filter(pole => pole.form === formularz && widoczny(pole));
    const pasujace = polaUslug.filter(pole => normalizujTekst(pole.value) === normalizujTekst(usluga));
    const wolne = polaUslug.filter(pole => !pole.value.trim());
    const kandydaci = pasujace.length ? pasujace : wolne.length ? wolne : polaUslug;
    if (kandydaci.length !== 1 || !kandydaci[0].closest("tr")) {
      throw new Error("Nie znaleziono jednoznacznego wiersza usługi. Wybierz usługę ręcznie w CRM. Nie wpisano zmian.");
    }
    const wiersz = kandydaci[0].closest("tr");
    dodaj(poleNazwane(wiersz, selektorUslugi, "Usługa"), usluga, "Usługa");
    for (const [nazwa, wartosc, etykieta] of [
      ["vat_pkwiu", "85.59.19.0", "PKWiU"], ["vat_jed", "219", "Jednostka miary"], ["vat_st", "211", "Stawka VAT"]
    ]) {
      const pole = poleNazwane(wiersz, `[name="params[${nazwa}][]"]:is(input, select)`, etykieta);
      if (nazwa === "vat_st" && pasujace.length && pole.value && pole.value !== "0") {
        dodaj(pole, pole.value, etykieta);
      } else {
        dodaj(pole, wartosc, etykieta);
      }
    }

    const zmiany = przypisania.filter(({ poprzednia, wartosc }) => poprzednia !== wartosc);
    const nadpisania = zmiany.filter(({ poprzednia }) => poprzednia !== "");
    const opisWartosci = (pole, wartosc) => pole instanceof HTMLSelectElement
      ? [...pole.options].find(opcja => opcja.value === wartosc)?.textContent.trim() ?? wartosc : wartosc;
    if (nadpisania.length && !window.confirm("Potwierdź zmiany w formularzu CRM:\n\n" + nadpisania.map(
      ({ pole, etykieta, poprzednia, wartosc }) => `${etykieta}: ${opisWartosci(pole, poprzednia)} → ${opisWartosci(pole, wartosc)}`
    ).join("\n"))) return null;

    const poprzednie = przypisania.map(przypisanie => {
      const { pole } = przypisanie;
      const komorka = kontenerAutofillu(pole);
      return { ...przypisanie, znacznik: pole.dataset.asystentAuto, komorka,
        wyrozniona: komorka?.classList.contains("asystent-crm-autofill-komorka") };
    });
    const nalezy = pole => pole.isConnected && pole.form === formularz;
    const synchronizuj = pole => {
      if (pole instanceof HTMLSelectElement) pole.dispatchEvent(new Event("asystent-opcje-odswiez-wybor", { bubbles: true }));
    };
    let etap = "formularz";
    try {
      for (const { pole, wartosc, etykieta } of zmiany) {
        etap = etykieta;
        if (!nalezy(pole) || pole.matches(":disabled, [readonly]")) throw new Error();
        wpiszWartosc(pole, wartosc);
        synchronizuj(pole);
      }
      for (const { pole, wartosc, etykieta } of przypisania) {
        etap = etykieta;
        if (!nalezy(pole) || pole.value !== wartosc) throw new Error();
      }
    } catch {
      for (const { pole, poprzednia, znacznik, komorka, wyrozniona } of poprzednie.reverse()) {
        if (!nalezy(pole)) continue;
        if (pole.value !== poprzednia) wpiszWartosc(pole, poprzednia);
        if (znacznik === undefined) delete pole.dataset.asystentAuto;
        else pole.dataset.asystentAuto = znacznik;
        komorka?.classList.toggle("asystent-crm-autofill-komorka", !!wyrozniona);
        synchronizuj(pole);
      }
      const pozostale = poprzednie.filter(({ pole, poprzednia }) => !nalezy(pole) || pole.value !== poprzednia);
      throw new Error(`Nie zweryfikowano pola „${etap}”. ${pozostale.length
        ? "Sprawdź ręcznie: " + pozostale.map(({ etykieta }) => etykieta).join(", ") + "."
        : "Przywrócono poprzednie wartości."}`);
    }
    return { zmienione: zmiany.map(({ etykieta }) => etykieta),
      zgodne: przypisania.filter(({ poprzednia, wartosc }) => poprzednia === wartosc).map(({ etykieta }) => etykieta), pominiete };
  }
  Object.assign(globalThis.AsystentCRM, { formularzOpcjiPustegoUczestnika, uzupelnijOpcjePustegoUczestnika });

  const oczekiwaniaWierszy = new Set();
  const niepotwierdzoneWiersze = new WeakMap();
  const niepotwierdzonePartie = new WeakSet();
  function sprawdzGotowoscWierszy(tabela) {
    if (niepotwierdzonePartie.has(tabela)) throw new Error("Nie potwierdzono przywrócenia pól poprzedniej partii. Sprawdź dane ręcznie i odśwież formularz po wyjaśnieniu wyniku.");
    const poprzednie = niepotwierdzoneWiersze.get(tabela);
    if (!poprzednie) return;
    const nowe = [...tabela.rows].filter(wiersz => !poprzednie.includes(wiersz));
    if (nowe.length === 1 && tabela.rows.length === poprzednie.length + 1 && widoczny(nowe[0])) {
      niepotwierdzoneWiersze.delete(tabela);
      return;
    }
    throw new Error("Poprzednie dodanie wiersza nie zostało potwierdzone. Nie ponawiaj kliknięcia. Sprawdź CRM i odśwież formularz po wyjaśnieniu wyniku.");
  }
  function sprawdzOczekiwaniaWierszy() { [...oczekiwaniaWierszy].forEach(sprawdz => sprawdz()); }
  async function wstawPustegoUczestnika(ustawienia, limit, liczba = 1, sterowanie = {}) {
    if (!Number.isInteger(liczba) || liczba < 1 || liczba > 100) throw new Error("Podaj całkowitą liczbę pustych uczestników od 1 do 100.");
    const kontekst = formularzDodajWielu();
    if (!kontekst) throw new Error("Nie znaleziono formularza uczestników na tej stronie.");
    sprawdzGotowoscWierszy(kontekst.tabela);
    const adres = location.href;
    const kontekstOperacji = globalThis.AsystentCRM.pobierzKontekstOperacji?.();
    const zmienionoKontekst = () => location.href !== adres ||
      (kontekstOperacji !== undefined && !globalThis.AsystentCRM.kontekstOperacjiAktualny(kontekstOperacji));
    const anulowano = () => sterowanie.anulowano?.() || zmienionoKontekst();
    sterowanie.postep?.({ stan: "trwa", etap: "wiersze", wykonane: 0, razem: liczba });
    const dane = globalThis.AsystentCRM.domyslneUczestnika(ustawienia, "pusty-uczestnik");
    const wolny = rekord => globalThis.AsystentCRM.rodzajUczestnika(rekord.pola.firstName.value, rekord.pola.lastName.value) === "pusty-formularz" &&
      Object.entries(rekord.pola).every(([nazwa, pole]) => pole.type === "checkbox" ? !pole.checked : pole.value === "" ||
        (pole.dataset.asystentAuto === "true" && pole.value === dane[nazwa]));
    const wybrane = [];
    let nowy = false;
    for (let indeks = 0; indeks < liczba; indeks++) {
      if (anulowano()) throw new Error("Anulowano lub zmieniono widok CRM. Sprawdź wiersze uczestników przed ponowieniem.");
      const aktualny = formularzDodajWielu();
      if (!aktualny || aktualny.tabela !== kontekst.tabela) throw new Error("Nie znaleziono formularza uczestników na tej stronie.");
      const dostepne = aktualny.rekordy.filter(rekord => !wybrane.some(wybrany => wybrany.wiersz === rekord.wiersz) && wolny(rekord));
      let rekord = dostepne.find(rekord => Object.values(rekord.pola).every(pole => pole.type === "checkbox" ? !pole.checked : pole.value === "")) || dostepne[0];
      if (!rekord) {
        if (!aktualny.przycisk) throw new Error("CRM nie utworzył nowego wiersza uczestnika.");
        const wiersz = await dodajWierszImportu(aktualny.tabela, aktualny.przycisk, anulowano, limit);
        rekord = formularzDodajWielu()?.rekordy.find(rekord => rekord.wiersz === wiersz);
        if (!rekord) throw new Error("CRM wymienił nowy wiersz.");
        if (zmienionoKontekst()) throw new Error("Zmieniono widok CRM. Sprawdź wiersze uczestników przed ponowieniem.");
        nowy = true;
        if (!wolny(rekord)) throw new Error("Nowy wiersz zawiera dane. Wstawianie zostało wstrzymane.");
      }
      wybrane.push(rekord);
    }
    if (anulowano()) throw new Error("Anulowano partię przed wpisaniem danych.");
    sterowanie.postep?.({ stan: "trwa", etap: "pola", wykonane: 0, razem: liczba });
    // Najpierw sprawdzamy całą partię, bez wpisywania części uczestników.
    const przypisania = wybrane.flatMap(rekord => {
      if (!wolny(rekord)) throw new Error("Wiersz zawiera nowe dane. Wstawianie zostało wstrzymane.");
      return Object.entries(rekord.pola).map(([nazwa, pole]) => ({ pole, wartosc: przygotujWartosc(pole, nazwa === "kierownik" ? "Nie" : dane[nazwa], nazwa === "email") }));
    });
    const poprzednie = przypisania.map(({ pole }) => ({ pole, wartosc: pole.type === "checkbox" ? pole.checked : pole.value,
      znacznik: pole.dataset.asystentAuto, komorka: kontenerAutofillu(pole), wyrozniona: kontenerAutofillu(pole)?.classList.contains("asystent-crm-autofill-komorka") }));
    // Przygotowanie i natywny setter zachowują surową pojedynczą spację.
    niepotwierdzonePartie.add(kontekst.tabela);
    try {
      przypisania.forEach(({ pole, wartosc }) => {
        if (zmienionoKontekst()) throw new Error("Zmieniono widok CRM. Sprawdź częściowo wpisane dane.");
        if (!pole.isConnected) throw new Error("CRM wymienił pola partii. Sprawdź dane ręcznie.");
        if ((pole.type === "checkbox" ? pole.checked : pole.value) !== wartosc) wpiszWartosc(pole, wartosc);
      });
      if (przypisania.some(({ pole, wartosc }) => !pole.isConnected || (pole.type === "checkbox" ? pole.checked : pole.value) !== wartosc)) throw new Error("CRM zmienił wpisane pola. Sprawdź wiersze uczestników.");
    } catch (blad) {
      if (zmienionoKontekst()) throw blad;
      poprzednie.forEach(({ pole, wartosc, znacznik, komorka, wyrozniona }) => {
        wpiszWartosc(pole, wartosc);
        if (znacznik === undefined) delete pole.dataset.asystentAuto;
        else pole.dataset.asystentAuto = znacznik;
        komorka?.classList.toggle("asystent-crm-autofill-komorka", !!wyrozniona);
      });
      if (poprzednie.every(({ pole, wartosc }) => pole.isConnected && (pole.type === "checkbox" ? pole.checked : pole.value) === wartosc)) niepotwierdzonePartie.delete(kontekst.tabela);
      throw blad;
    }
    niepotwierdzonePartie.delete(kontekst.tabela);
    wybrane.forEach(rekord => { rekord.wiersz.dataset.asystentZrodlo = dane.zrodlo; });
    sterowanie.postep?.({ stan: "zakonczony", etap: "weryfikacja", wykonane: liczba, razem: liczba });
    return nowy;
  }
  Object.assign(globalThis.AsystentCRM, { formularzDodajWielu, wstawPustegoUczestnika, sprawdzOczekiwaniaWierszy });

  function przyciskiDodawania() {
    const potwierdzony = formularzDodajWielu()?.przycisk;
    return [...(potwierdzony ? [potwierdzony] : []), ...document.querySelectorAll('button, input[type=button], input[type=submit]')].filter(przycisk =>
      przycisk === potwierdzony ||
      widoczny(przycisk) && !przycisk.disabled && normalizujTekst(przycisk.textContent || przycisk.value) === "dodaj");
  }

  function przygotujWierszImportu(wiersz, kolumnaImienia, kolumnaNazwiska, osoba, domyslne, kolumny) {
    if (osoba.orientacja === "AMBIGUOUS" || !osoba.kolejnoscPotwierdzona || !osoba.firstName || !osoba.lastName) throw new Error("Najpierw rozstrzygnij kolejność imienia i nazwiska.");
    const potwierdzony = formularzDodajWielu()?.rekordy.find(rekord => rekord.wiersz === wiersz);
    if (potwierdzony) {
      const dane = { ...domyslne, ...Object.fromEntries(["rola", "telefon", "telefon2"].filter(nazwa => osoba[nazwa]).map(nazwa => [nazwa, osoba[nazwa]])), firstName: osoba.firstName, lastName: osoba.lastName, email: osoba.email || domyslne.email };
      return Object.entries(potwierdzony.pola).filter(([nazwa]) => nazwa !== "kierownik")
        .map(([nazwa, pole]) => ({ pole, wartosc: przygotujWartosc(pole, dane[nazwa]) }));
    }
    const przypisania = [[kolumnaImienia, osoba.firstName], [kolumnaNazwiska, osoba.lastName]];
    const pozostale = [ [["stan", "rola", "stan/rola", "stanowisko"], osoba.rola || domyslne.rola], [["telefon", "telefon 1"], osoba.telefon || domyslne.telefon],
      [["telefon 2", "telefon2"], osoba.telefon2 || domyslne.telefon2], [["e-mail", "email"], osoba.email || domyslne.email] ];
    pozostale.forEach(([etykiety, wartosc]) => {
      const pasujace = kolumny.map((nazwa, indeks) => etykiety.includes(normalizujNaglowek(nazwa)) ? indeks : -1).filter(indeks => indeks >= 0);
      if (pasujace.length !== 1) throw new Error(`Brak jednoznacznej kolumny ${etykiety[0]}. Sprawdź nagłówki CRM.`);
      przypisania.push([pasujace[0], wartosc]);
    });
    const uzyte = new Set();
    return przypisania.map(([indeks, wartosc]) => {
      const pola = [...(wiersz.cells[indeks]?.querySelectorAll("input, select, textarea") ?? [])].filter(pole => widoczny(pole) && pole.type !== "hidden");
      if (pola.length !== 1 || uzyte.has(pola[0])) throw new Error("Brak jednoznacznego pola uczestnika. Sprawdź kolumny CRM.");
      uzyte.add(pola[0]);
      return { pole: pola[0], wartosc: przygotujWartosc(pola[0], wartosc) };
    });
  }

  async function dodajWierszImportu(tabela, przycisk, anulowano, limit = 5000) {
    if (!widoczny(tabela) || !widoczny(przycisk) || przycisk.disabled || !przyciskiDodawania().includes(przycisk)) throw new Error("Potwierdzony przycisk Dodaj lub tabela jest niedostępna.");
    sprawdzGotowoscWierszy(tabela);
    const poprzednie = [...tabela.rows];
    niepotwierdzoneWiersze.set(tabela, poprzednie);
    return new Promise((rozwiaz, odrzuc) => {
      let zegar;
      const zakoncz = (blad, wiersz) => { oczekiwaniaWierszy.delete(sprawdz); clearTimeout(zegar); blad ? odrzuc(blad) : rozwiaz(wiersz); };
      const sprawdz = () => {
        if (anulowano()) return zakoncz(new Error("Anulowano import."));
        if (!widoczny(tabela)) return zakoncz(new Error("Tabela CRM została wymieniona. Sprawdź wynik przed ponowieniem."));
        const nowe = [...tabela.rows].filter(wiersz => !poprzednie.includes(wiersz));
        if (tabela.rows.length === poprzednie.length + 1 && nowe.length === 1 && widoczny(nowe[0])) { niepotwierdzoneWiersze.delete(tabela); zakoncz(null, nowe[0]); }
        else if (nowe.length) zakoncz(new Error("Nieoczekiwana zmiana wierszy CRM. Sprawdź tabelę."));
      };
      oczekiwaniaWierszy.add(sprawdz);
      zegar = setTimeout(() => zakoncz(new Error(anulowano() ? "Anulowano import. Sprawdź ostatni wiersz CRM." : "Timeout: CRM nie potwierdził dodania wiersza. Sprawdź tabelę przed ponowieniem.")), limit);
      try { przycisk.click(); sprawdz(); } catch (blad) { zakoncz(blad); }
    });
  }

  Object.assign(globalThis.AsystentCRM, { przyciskiDodawania, przygotujWierszImportu, dodajWierszImportu, sprawdzGotowoscWierszy });
  const celeNawigacji = ["Strona główna", "Dodaj nowego klienta", "Zweryfikuj NIP odbiorcy", "Dodaj szkolenie – Z", "Dodaj nowe szkolenie"];
  function znajdzNawigacje() {
    return celeNawigacji.map(etykieta => {
      const pasujace = [...document.querySelectorAll("a[href]")].filter(odnosnik => {
        if (!widoczny(odnosnik) || normalizujTekst(odnosnik.textContent) !== normalizujTekst(etykieta)) return false;
        const adres = new URL(odnosnik.href, location.href);
        return adres.origin === "https://crm-semper.pl" && adres.pathname.startsWith("/cmr/wavepanel/") && !adres.username && !adres.password;
      });
      return { etykieta, odnosnik: pasujace.length === 1 ? pasujace[0] : null, liczba: pasujace.length };
    });
  }

  Object.assign(globalThis.AsystentCRM, { widoczny, znajdzTabele, normalizujNaglowek, rozpoznajTabeleDodajWielu, rozpoznajPrzyciskDodaj, odczytajUczestnikow, znajdzPola, ocenPole, przygotujWartosc, wpiszWartosc, znajdzNawigacje });
})();
