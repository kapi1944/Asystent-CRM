(() => {
  "use strict";
  if (globalThis.asystentWyborKlienta) return;
  const pamiec = new Map();
  const oczekujace = new Map();
  const podlaczone = new WeakSet();
  const normalizujNip = wartosc => String(wartosc ?? "").replace(/\D/g, "");

  // Konfigurację przekazuje wyłącznie adapter potwierdzonego pola i danych CRM.
  function podlacz({ pole, biblioteka, odczytajRekord, pobierzNip }) {
    const instancja = biblioteka(pole).autocomplete("instance");
    if (!instancja || typeof odczytajRekord !== "function") throw new Error("Brak potwierdzonej instancji lub adaptera danych klienta.");
    if (podlaczone.has(instancja)) return;
    podlaczone.add(instancja);
    const wiersze = new WeakMap();
    const renderujOryginalny = instancja._renderItem;

    async function odczytajNip(rekord) {
      const identyfikator = String(rekord.identyfikator ?? "");
      if (rekord.nip !== undefined) {
        const nip = normalizujNip(rekord.nip);
        if (identyfikator) pamiec.set(identyfikator, nip);
        return nip;
      }
      if (!identyfikator) return "";
      if (pamiec.has(identyfikator)) return pamiec.get(identyfikator);
      if (typeof pobierzNip !== "function") return "";
      if (!oczekujace.has(identyfikator)) {
        const zadanie = Promise.resolve().then(() => pobierzNip(identyfikator))
          .then(wartosc => {
            const nip = normalizujNip(wartosc);
            pamiec.set(identyfikator, nip);
            return nip;
          }).finally(() => oczekujace.delete(identyfikator));
        oczekujace.set(identyfikator, zadanie);
      }
      return oczekujace.get(identyfikator);
    }

    function wzbogac() {
      const lista = instancja.menu.element[0];
      if (!lista.isConnected || !lista.getClientRects().length || biblioteka(lista).css("display") === "none") return;
      for (const wiersz of lista.children) {
        const opis = wiersze.get(wiersz);
        if (!opis || !wiersz.getClientRects().length) continue;
        const { rekord, kolumna } = opis;
        if (opis.odczytywany) continue;
        opis.odczytywany = true;
        odczytajNip(rekord).then(nip => {
          if (wiersz.isConnected && wiersze.get(wiersz) === opis) kolumna.textContent = nip;
        }).catch(() => { /* Błąd odczytu nie blokuje wyboru klienta. */ });
      }
    }

    instancja._renderItem = function (lista, pozycja) {
      const wynik = renderujOryginalny.call(this, lista, pozycja);
      const wiersz = wynik[0];
      const rekord = odczytajRekord(pozycja);
      if (!rekord || wiersz.hasAttribute("data-asystent-nip")) return wynik;
      // Zachowujemy oryginalny element menu, jego zdarzenia oraz dane jQuery UI.
      const zawartosc = wiersz.firstElementChild;
      if (!zawartosc) return wynik;
      const nazwa = document.createElement("span");
      nazwa.className = "asystent-klient-nazwa";
      nazwa.title = String(rekord.nazwa ?? zawartosc.textContent);
      nazwa.append(...zawartosc.childNodes);
      const kolumna = document.createElement("span");
      kolumna.className = "asystent-klient-nip";
      zawartosc.classList.add("asystent-klient-wiersz");
      zawartosc.append(nazwa, kolumna);
      wiersz.setAttribute("data-asystent-nip", "");
      wiersze.set(wiersz, { rekord, kolumna, odczytywany: false });
      return wynik;
    };
    biblioteka(pole).on("autocompleteopen.asystentNip", wzbogac);
  }
  function opiszDopasowanie(rekord) {
    const nip = normalizujNip(rekord.nip);
    return [rekord.nazwa, rekord.miejscowosc, nip && `NIP ${nip}`, `ID ${rekord.identyfikator}`].filter(Boolean).join(" — ");
  }

  globalThis.asystentWyborKlienta = { podlacz, normalizujNip, opiszDopasowanie };
})();
