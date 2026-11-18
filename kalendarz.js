(() => {
  "use strict";

  function ukladMiesiecy(konfiguracja) {
    return konfiguracja.uklad === "pionowy" ? [konfiguracja.liczbaMiesiecy, 1] : [1, konfiguracja.liczbaMiesiecy];
  }

  function ocenDzien(data, dzisiaj = new Date()) {
    const poczatekDnia = new Date(dzisiaj.getFullYear(), dzisiaj.getMonth(), dzisiaj.getDate());
    return [true, [data.getDay() === 0 || data.getDay() === 6 ? "asystent-weekend" : "",
      data < poczatekDnia ? "asystent-przeszla" : ""].filter(Boolean).join(" ")];
  }

  function obliczPozycje(pole, oknoKalendarza, ekran, przewiniecie = { x: 0, y: 0 }, wysrodkuj = false) {
    const margines = 8;
    const dol = ekran.height - pole.bottom - margines;
    const gora = pole.top - margines;
    const podPolem = oknoKalendarza.height <= dol || (oknoKalendarza.height > gora && dol >= gora);
    const miejsce = Math.max(0, podPolem ? dol : gora);
    const wysokosc = Math.min(oknoKalendarza.height, miejsce);
    const lewa = wysrodkuj ? pole.left + (pole.width - oknoKalendarza.width) / 2 : pole.left;
    return {
      left: przewiniecie.x + Math.max(margines, Math.min(lewa, ekran.width - oknoKalendarza.width - margines)),
      top: przewiniecie.y + (podPolem ? pole.bottom + margines : pole.top - wysokosc - margines),
      maxHeight: miejsce,
      maxWidth: Math.max(0, ekran.width - margines * 2)
    };
  }

  function podlaczKalendarz(jquery, pole, poleOd = null, konfiguracja = { liczbaMiesiecy: 2, uklad: "poziomy" }) {
    if (!jquery?.datepicker || !jquery.data(pole, "datepicker")) return null;
    const instancja = jquery.data(pole, "datepicker");
    if (instancja.input?.[0] !== pole) return null;
    const istniejacy = jquery.data(pole, "asystentKalendarz");
    if (istniejacy?.pole === pole && istniejacy.instancja === instancja) {
      istniejacy.poleOd = poleOd || istniejacy.poleOd;
      istniejacy.konfiguracja = konfiguracja;
      return istniejacy;
    }
    // clone(true) kopiuje dane jQuery, ale nie natywne listenery Asystenta.
    if (istniejacy?.pole === pole) istniejacy.odlacz();
    const oryginalne = { ...instancja.settings };
    const poprzednie = { ...oryginalne };
    for (const nazwa of ["beforeShow", "beforeShowDay", "onClose", "defaultDate"]) {
      poprzednie[nazwa] = jquery(pole).datepicker("option", nazwa);
    }
    const wartoscPola = pole.value;
    const polaAlternatywne = jquery(jquery(pole).datepicker("option", "altField") || []).toArray()
      .map(wezel => ({ wezel, wartosc: wezel.value }));
    const regulyDaty = { beforeShow: poprzednie.beforeShow, beforeShowDay: poprzednie.beforeShowDay,
      minDate: jquery(pole).datepicker("option", "minDate") };
    const stan = { pole, instancja, poleOd, konfiguracja, regulyDaty, swiadomeOtwarcie: false };
    const oknoKalendarza = jquery(pole).datepicker("widget")[0];
    // Opcja showOn odtwarza przycisk. detach zachowuje własne handlery CRM na oryginalnym węźle.
    const oryginalnyPrzycisk = instancja.trigger?.detach();
    const oryginalnyDopisek = instancja.append?.detach();
    instancja.trigger = jquery([]);
    instancja.append = jquery([]);
    let klatka = 0;
    let otwarty = false;
    let stylOkna = null;
    let odlaczony = false;

    function przywrocOkno() {
      oknoKalendarza.classList.remove("asystent-crm-kalendarz");
      delete oknoKalendarza.dataset.asystentUklad;
      delete oknoKalendarza.dataset.asystentMiesiace;
      if (stylOkna) {
        Object.assign(oknoKalendarza.style, stylOkna);
        stylOkna = null;
      }
    }

    function ustawPozycje() {
      if (!otwarty || !pole.isConnected || !oknoKalendarza.getClientRects().length) return;
      oknoKalendarza.style.maxHeight = "";
      oknoKalendarza.style.maxWidth = Math.max(0, innerWidth - 16) + "px";
      // Usuń chwilowe przepełnienie po natywnym pozycjonowaniu przed odczytem scrollX.
      oknoKalendarza.style.left = "0px";
      const pozycja = obliczPozycje(pole.getBoundingClientRect(), oknoKalendarza.getBoundingClientRect(),
        { width: innerWidth, height: innerHeight }, { x: scrollX, y: scrollY }, Number(oknoKalendarza.dataset.asystentMiesiace) > 1);
      Object.assign(oknoKalendarza.style, { position: "absolute", left: pozycja.left + "px", top: pozycja.top + "px",
        maxHeight: pozycja.maxHeight + "px", maxWidth: pozycja.maxWidth + "px", overflow: "auto" });
    }

    function zaplanujPozycje() {
      cancelAnimationFrame(klatka);
      klatka = requestAnimationFrame(ustawPozycje);
    }

    jquery(pole).datepicker("option", {
      numberOfMonths: ukladMiesiecy(konfiguracja), showCurrentAtPos: 0, stepMonths: 1,
      minDate: null, showOn: "button", showAnim: "", buttonText: "Otwórz kalendarz",
      beforeShowDay(data) {
        const wynik = poprzednie.beforeShowDay?.call(pole, data) || [];
        const ocena = ocenDzien(data);
        return [true, [wynik[1], ocena[1]].filter(Boolean).join(" "), wynik[2] || ""];
      },
      beforeShow(wezel, opis) {
        if (!stan.swiadomeOtwarcie) return false;
        stan.swiadomeOtwarcie = false;
        const wynik = poprzednie.beforeShow?.call(pole, wezel, opis);
        if (wynik === false) return false;
        const ustawienia = { ...wynik, minDate: null, numberOfMonths: ukladMiesiecy(stan.konfiguracja), showCurrentAtPos: 0,
          stepMonths: 1, showOn: "button", showAnim: "" };
        if (!pole.value.trim() && stan.poleOd?.value.trim()) {
          try {
            const instancjaOd = jquery.data(stan.poleOd, "datepicker");
            const format = jquery(instancjaOd ? stan.poleOd : pole).datepicker("option", "dateFormat");
            const data = jquery.datepicker.parseDate(format, stan.poleOd.value, (instancjaOd || instancja).settings);
            ustawienia.defaultDate = new Date(data.getFullYear(), data.getMonth(), 1);
          } catch { /* Niepoprawna data nie zmienia miesiąca ani wartości pola. */ }
        } else ustawienia.defaultDate = poprzednie.defaultDate ?? null;
        stylOkna = Object.fromEntries(["position", "left", "top", "maxHeight", "maxWidth", "overflow"].map(nazwa => [nazwa, oknoKalendarza.style[nazwa]]));
        oknoKalendarza.classList.add("asystent-crm-kalendarz");
        oknoKalendarza.dataset.asystentUklad = stan.konfiguracja.uklad;
        oknoKalendarza.dataset.asystentMiesiace = stan.konfiguracja.liczbaMiesiecy;
        oknoKalendarza.scrollTop = 0;
        oknoKalendarza.scrollLeft = 0;
        otwarty = true;
        zaplanujPozycje();
        return ustawienia;
      },
      onClose(tekst, opis) {
        otwarty = false;
        cancelAnimationFrame(klatka);
        przywrocOkno();
        poprzednie.onClose?.call(pole, tekst, opis);
      }
    });
    // Zmiana opcji jQuery UI może przeformatować istniejącą wartość i altField.
    pole.value = wartoscPola;
    pole.classList.add("asystent-crm-pole-kalendarza");
    polaAlternatywne.forEach(({ wezel, wartosc }) => { wezel.value = wartosc; });

    function otworz(zdarzenie) {
      if (!zdarzenie.isTrusted || pole.disabled || pole.readOnly) return;
      stan.swiadomeOtwarcie = true;
      jquery(pole).datepicker("show");
      stan.swiadomeOtwarcie = false;
    }
    pole.addEventListener("click", otworz);
    function obsluzKlawisz(zdarzenie) {
      if (["Enter", "ArrowDown"].includes(zdarzenie.key)) { zdarzenie.preventDefault(); otworz(zdarzenie); }
    }
    pole.addEventListener("keydown", obsluzKlawisz);
    // Delegowanie obejmuje też przycisk odtworzony przez zmianę opcji jQuery UI.
    function obsluzPrzycisk(zdarzenie) {
      const przycisk = jquery.data(pole, "datepicker")?.trigger?.[0];
      if (zdarzenie.isTrusted && przycisk?.contains(zdarzenie.target)) {
        zdarzenie.preventDefault();
        zdarzenie.stopImmediatePropagation();
        if (otwarty) jquery(pole).datepicker("hide");
        else otworz(zdarzenie);
      }
    }
    document.addEventListener("click", obsluzPrzycisk, true);
    const obserwator = new MutationObserver(zaplanujPozycje);
    obserwator.observe(oknoKalendarza, { childList: true, subtree: true });
    addEventListener("scroll", zaplanujPozycje, true);
    addEventListener("resize", zaplanujPozycje);
    stan.odlacz = () => {
      if (odlaczony) return;
      odlaczony = true;
      if (otwarty) jquery(pole).datepicker("hide");
      cancelAnimationFrame(klatka);
      obserwator.disconnect();
      pole.removeEventListener("click", otworz);
      pole.removeEventListener("keydown", obsluzKlawisz);
      document.removeEventListener("click", obsluzPrzycisk, true);
      removeEventListener("scroll", zaplanujPozycje, true);
      removeEventListener("resize", zaplanujPozycje);
      if (jquery.data(pole, "datepicker") === instancja) {
        const wartosc = pole.value;
        const alternatywne = jquery(jquery(pole).datepicker("option", "altField") || []).toArray()
          .map(wezel => [wezel, wezel.value]);
        // Przywracamy tylko opcje dotknięte przez adapter i beforeShow CRM.
        const nazwy = ["numberOfMonths", "showCurrentAtPos", "stepMonths", "minDate", "showOn", "showAnim", "buttonText", "beforeShowDay", "beforeShow", "onClose", "defaultDate"];
        const przywracane = Object.fromEntries(nazwy.map(nazwa => [nazwa,
          Object.prototype.hasOwnProperty.call(oryginalne, nazwa) ? oryginalne[nazwa] : jquery.datepicker._defaults[nazwa]]));
        jquery(pole).datepicker("option", przywracane);
        if (oryginalnyPrzycisk?.length) {
          instancja.trigger.replaceWith(oryginalnyPrzycisk);
          instancja.trigger = oryginalnyPrzycisk;
        }
        if (oryginalnyDopisek?.length) {
          instancja.append.replaceWith(oryginalnyDopisek);
          instancja.append = oryginalnyDopisek;
        }
        for (const nazwa of nazwy) {
          if (!Object.prototype.hasOwnProperty.call(oryginalne, nazwa)) delete instancja.settings[nazwa];
        }
        pole.value = wartosc;
        alternatywne.forEach(([wezel, wartosc]) => { wezel.value = wartosc; });
      }
      pole.classList.remove("asystent-crm-pole-kalendarza");
      if (jquery.data(pole, "asystentKalendarz") === stan) jquery.removeData(pole, "asystentKalendarz");
    };
    jquery.data(pole, "asystentKalendarz", stan);
    return stan;
  }

  const modul = { ukladMiesiecy, ocenDzien, obliczPozycje, podlaczKalendarz };
  if (typeof module !== "undefined" && module.exports) module.exports = modul;
  else globalThis.AsystentKalendarz = modul;
})();
