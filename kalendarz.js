(() => {
  "use strict";

  function ocenDzien(data, dzisiaj = new Date()) {
    const poczatekDnia = new Date(dzisiaj.getFullYear(), dzisiaj.getMonth(), dzisiaj.getDate());
    return [true, [data.getDay() === 0 || data.getDay() === 6 ? "asystent-weekend" : "",
      data < poczatekDnia ? "asystent-przeszla" : ""].filter(Boolean).join(" ")];
  }

  function obliczPozycje(pole, oknoKalendarza, ekran, przewiniecie = { x: 0, y: 0 }) {
    const margines = 8;
    const dol = ekran.height - pole.bottom - margines;
    const gora = pole.top - margines;
    const podPolem = oknoKalendarza.height <= dol || (oknoKalendarza.height > gora && dol >= gora);
    const miejsce = Math.max(0, podPolem ? dol : gora);
    const wysokosc = Math.min(oknoKalendarza.height, miejsce);
    return {
      left: przewiniecie.x + Math.max(margines, Math.min(pole.left, ekran.width - oknoKalendarza.width - margines)),
      top: przewiniecie.y + (podPolem ? pole.bottom + margines : pole.top - wysokosc - margines),
      maxHeight: miejsce,
      maxWidth: Math.max(0, ekran.width - margines * 2)
    };
  }

  function podlaczKalendarz(jquery, pole, poleOd = null) {
    if (!jquery?.datepicker || !jquery.data(pole, "datepicker")) return null;
    const instancja = jquery.data(pole, "datepicker");
    const istniejacy = jquery.data(pole, "asystentKalendarz");
    if (istniejacy?.pole === pole && istniejacy.instancja === instancja) {
      istniejacy.poleOd = poleOd || istniejacy.poleOd;
      return istniejacy;
    }
    // clone(true) kopiuje dane jQuery, ale nie natywne listenery Asystenta.
    if (istniejacy?.pole === pole) istniejacy.odlacz();
    const poprzednie = { ...instancja.settings };
    for (const nazwa of ["beforeShow", "beforeShowDay", "onClose", "defaultDate"]) {
      poprzednie[nazwa] = jquery(pole).datepicker("option", nazwa);
    }
    const wartoscPola = pole.value;
    const polaAlternatywne = jquery(jquery(pole).datepicker("option", "altField") || []).toArray()
      .map(wezel => ({ wezel, wartosc: wezel.value }));
    const stan = { pole, instancja, poleOd, swiadomeOtwarcie: false };
    const oknoKalendarza = jquery(pole).datepicker("widget")[0];
    let klatka = 0;
    let otwarty = false;

    function ustawPozycje() {
      if (!otwarty || !pole.isConnected || !oknoKalendarza.getClientRects().length) return;
      oknoKalendarza.style.maxHeight = "";
      oknoKalendarza.style.maxWidth = "";
      const pozycja = obliczPozycje(pole.getBoundingClientRect(), oknoKalendarza.getBoundingClientRect(),
        { width: innerWidth, height: innerHeight }, { x: scrollX, y: scrollY });
      Object.assign(oknoKalendarza.style, { position: "absolute", left: pozycja.left + "px", top: pozycja.top + "px",
        maxHeight: pozycja.maxHeight + "px", maxWidth: pozycja.maxWidth + "px", overflow: "auto" });
    }

    function zaplanujPozycje() {
      cancelAnimationFrame(klatka);
      klatka = requestAnimationFrame(ustawPozycje);
    }

    jquery(pole).datepicker("option", {
      numberOfMonths: 2, showCurrentAtPos: 0, stepMonths: 1,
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
        const ustawienia = { ...wynik, minDate: null, numberOfMonths: 2, showCurrentAtPos: 0,
          showOn: "button", showAnim: "" };
        if (!pole.value.trim() && stan.poleOd?.value.trim()) {
          try {
            const instancjaOd = jquery.data(stan.poleOd, "datepicker");
            const format = jquery(instancjaOd ? stan.poleOd : pole).datepicker("option", "dateFormat");
            const data = jquery.datepicker.parseDate(format, stan.poleOd.value, (instancjaOd || instancja).settings);
            ustawienia.defaultDate = new Date(data.getFullYear(), data.getMonth(), 1);
          } catch { /* Niepoprawna data nie zmienia miesiąca ani wartości pola. */ }
        } else ustawienia.defaultDate = poprzednie.defaultDate ?? null;
        oknoKalendarza.classList.add("asystent-crm-kalendarz");
        otwarty = true;
        zaplanujPozycje();
        return ustawienia;
      },
      onClose(tekst, opis) {
        otwarty = false;
        cancelAnimationFrame(klatka);
        oknoKalendarza.classList.remove("asystent-crm-kalendarz");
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
      cancelAnimationFrame(klatka);
      obserwator.disconnect();
      pole.removeEventListener("click", otworz);
      pole.removeEventListener("keydown", obsluzKlawisz);
      document.removeEventListener("click", obsluzPrzycisk, true);
      removeEventListener("scroll", zaplanujPozycje, true);
      removeEventListener("resize", zaplanujPozycje);
    };
    jquery.data(pole, "asystentKalendarz", stan);
    return stan;
  }

  const modul = { ocenDzien, obliczPozycje, podlaczKalendarz };
  if (typeof module !== "undefined" && module.exports) module.exports = modul;
  else globalThis.AsystentKalendarz = modul;
})();
