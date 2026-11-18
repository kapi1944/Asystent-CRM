"use strict";
const polaczeniaPanelu = new Set();
let stylePanelu;
function pobierzStylePanelu() {
  stylePanelu ??= Promise.all(["system-wizualny.css", "panel.css", "motyw-paleta.css", "motyw-panel.css"].map(async plik => {
    const odpowiedz = await fetch(chrome.runtime.getURL(plik));
    if (!odpowiedz.ok) throw new Error("Brak lokalnego arkusza stylów.");
    return odpowiedz.text();
  })).then(arkusze => arkusze.join("\n")).catch(blad => { stylePanelu = undefined; throw blad; });
  return stylePanelu;
}
chrome.runtime.onInstalled?.addListener(async szczegoly => {
  if (szczegoly.reason !== "install") return;
  try {
    const zapis = await chrome.storage.local.get(null);
    // Obecność dowolnego wcześniejszego zapisu chroni również instalacje sprzed F5.
    if (Object.keys(zapis).length) return;
    await chrome.storage.local.set({ asystentUstawienia: {
      trybPanelu: chrome.sidePanel?.open ? "boczny" : "plywajacy", trybInterfejsu: "standardowy",
      domyslneSzablonySemper: false, konfiguracjaZakonczona: false
    }, asystentLogoCRM: { wlaczone: true, wyswietlanaNazwa: "UŻYTKOWNIK" } });
    await chrome.tabs.create({ url: chrome.runtime.getURL("ustawienia.html") });
  } catch { /* Konfiguracja pozostaje dostępna w opcjach rozszerzenia. */ }
});
function stronaCRM(adres) {
  try {
    const url = new URL(adres);
    return url.origin === "https://crm-semper.pl" && url.pathname.startsWith("/cmr/wavepanel/");
  } catch { return false; }
}
function otworzPanel(okno) {
  // Wywołanie API musi poprzedzać jakiekolwiek oczekiwanie asynchroniczne.
  if (!chrome.sidePanel?.open) return Promise.resolve({ otwarto: false });
  try { return chrome.sidePanel.open({ windowId: okno }).then(() => {
    // W starszym Chrome panel bez close() może nadal istnieć jako nieaktywny widok.
    void chrome.runtime.sendMessage?.({ kanal: "asystent-panel", typ: "wznowWidok", okno })?.catch(() => {});
    return { otwarto: true };
  }, () => ({ otwarto: false })); }
  catch { return Promise.resolve({ otwarto: false }); }
}
chrome.runtime.onMessage.addListener((wiadomosc, nadawca, odpowiedz) => {
  if (wiadomosc?.kanal === "asystent-panel" && wiadomosc.typ === "style" && nadawca.id === chrome.runtime.id &&
      nadawca.tab && stronaCRM(nadawca.url || nadawca.tab.url)) {
    pobierzStylePanelu().then(styl => odpowiedz({ styl })).catch(() => odpowiedz({ blad: "Nie można wczytać lokalnych stylów." }));
    return true;
  }
  if (wiadomosc?.kanal === "asystent-konfiguracja" && nadawca.id === chrome.runtime.id &&
      nadawca.url === chrome.runtime.getURL("ustawienia.html") && wiadomosc.typ === "sprawdz") {
    void (async () => {
      const karty = await chrome.tabs.query({ currentWindow: true });
      const raporty = await Promise.all(karty.map(karta => chrome.tabs.sendMessage(karta.id,
        { kanal: "asystent-panel", typ: "raport" }).then(wynik => wynik?.raport).catch(() => null)));
      const dostepne = raporty.filter(Boolean);
      odpowiedz({ polaczono: dostepne.length > 0, liczbaKart: dostepne.length, raport: dostepne[0] || null });
    })().catch(() => odpowiedz({ polaczono: false, liczbaKart: 0 }));
    return true;
  }
  if (wiadomosc?.kanal === "asystent-panel" && wiadomosc.typ === "ustawienia" && nadawca.id === chrome.runtime.id &&
      nadawca.tab && stronaCRM(nadawca.url || nadawca.tab.url)) {
    chrome.tabs.create({ url: chrome.runtime.getURL("ustawienia.html") }).then(() => odpowiedz({ otwarto: true })).catch(() => odpowiedz({ otwarto: false }));
    return true;
  }
  if (wiadomosc?.kanal === "asystent-panel" && wiadomosc.typ === "otworz" && nadawca.id === chrome.runtime.id && nadawca.tab && stronaCRM(nadawca.url || nadawca.tab.url)) {
    otworzPanel(nadawca.tab.windowId).then(odpowiedz);
    return true;
  }
  if (wiadomosc?.akcja !== "otworzGeneratorProgramu" || nadawca.id !== chrome.runtime.id || !nadawca.tab) return;
  if (!stronaCRM(nadawca.url || nadawca.tab.url)) return;
  chrome.tabs.create({ url: chrome.runtime.getURL("program-generator.html") })
    .then(() => odpowiedz({ otwarto: true })).catch(() => odpowiedz({ otwarto: false }));
  return true;
});

chrome.action?.onClicked.addListener(karta => {
  otworzPanel(karta.windowId).then(wynik => {
    if (!wynik.otwarto) void chrome.tabs.sendMessage(karta.id, { kanal: "asystent-panel", typ: "plywajacy" }).catch(() => {});
  });
});

chrome.runtime.onConnect?.addListener(port => {
  if (port.name !== "asystent-panel-boczny" || port.sender?.id !== chrome.runtime.id || port.sender?.url !== chrome.runtime.getURL("sidepanel.html") || port.sender?.tab) { port.disconnect(); return; }
  const polaczenie = { port, sesja: crypto.randomUUID(), okno: null, karta: null, generacja: 0, kontekst: null, zajety: false, wstrzymany: false, ostatniNumer: 0 };
  polaczeniaPanelu.add(polaczenie);
  const wyslij = wiadomosc => { try { port.postMessage(wiadomosc); } catch { /* Zamknięty widok nie wznawia automatycznie pływającego. */ } };
  function uniewaznij(tekst, kod = "CONNECTION_LOST") {
    polaczenie.generacja++;
    polaczenie.kontekst = null;
    wyslij({ typ: "brak", tekst, kod });
  }
  async function aktywnaKarta() {
    const [karta] = await chrome.tabs.query({ active: true, windowId: polaczenie.okno });
    return karta?.id;
  }
  async function odswiez() {
    if (polaczenie.okno === null || polaczenie.zajety || polaczenie.wstrzymany) return;
    polaczenie.zajety = true;
    const generacja = polaczenie.generacja;
    try {
      const karta = await aktywnaKarta();
      if (generacja !== polaczenie.generacja) return;
      if (karta !== polaczenie.karta) { polaczenie.karta = karta; uniewaznij("Łączenie z aktywną kartą…", "CONNECTION_PENDING"); return; }
      const wynik = await chrome.tabs.sendMessage(karta, { kanal: "asystent-panel", typ: "stan", sesja: polaczenie.sesja });
      if (generacja !== polaczenie.generacja) return;
      if (!wynik?.stan) throw new Error();
      polaczenie.kontekst = wynik.stan.kontekst;
      wyslij({ typ: "stan", karta, ...wynik.stan });
    } catch { if (generacja === polaczenie.generacja) uniewaznij("Brak połączenia z Asystentem w aktywnej karcie. Otwórz CRM lub odśwież stronę po przeładowaniu rozszerzenia."); }
    finally { polaczenie.zajety = false; }
  }
  polaczenie.odswiez = odswiez;
  polaczenie.uniewaznij = uniewaznij;
  port.onMessage.addListener(async wiadomosc => {
    try {
      if (wiadomosc?.typ === "polacz" && Number.isInteger(wiadomosc.okno)) {
        polaczenie.okno = wiadomosc.okno;
        for (const inne of polaczeniaPanelu) if (inne !== polaczenie && inne.okno === polaczenie.okno) inne.port.disconnect();
        polaczenie.karta = await aktywnaKarta();
        await odswiez();
      } else if (wiadomosc?.typ === "odswiez") {
        if (polaczenie.wstrzymany) wyslij({ typ: "brak", tekst: "Aktywny jest panel pływający. Możesz zamknąć ten panel.", kod: "PANEL_FLOATING_ACTIVE" });
        else await odswiez();
      }
      else if (wiadomosc?.typ === "akcja" || wiadomosc?.typ === "plywajacy") {
        const generacja = polaczenie.generacja;
        if (polaczenie.zajety || polaczenie.wstrzymany || !polaczenie.kontekst || wiadomosc.karta !== polaczenie.karta ||
            wiadomosc.kontekst?.dokument !== polaczenie.kontekst.dokument || wiadomosc.kontekst?.wersja !== polaczenie.kontekst.wersja) throw new Error("Nieaktualny kontekst karty. Sprawdź połączenie.");
        polaczenie.zajety = true;
        if (await aktywnaKarta() !== polaczenie.karta || generacja !== polaczenie.generacja) throw new Error("Zmieniono aktywną kartę. Polecenie nie zostało wykonane.");
        if (!Number.isSafeInteger(wiadomosc.numer) || wiadomosc.numer <= polaczenie.ostatniNumer) throw new Error("Powtórzone polecenie zostało pominięte.");
        polaczenie.ostatniNumer = wiadomosc.numer;
        if (wiadomosc.typ === "plywajacy") {
          polaczenie.wstrzymany = true;
          uniewaznij("Aktywny jest panel pływający. Możesz zamknąć ten panel.", "PANEL_FLOATING_ACTIVE");
          await chrome.tabs.sendMessage(polaczenie.karta, { kanal: "asystent-panel", typ: "plywajacy" });
          if (chrome.sidePanel?.close) await chrome.sidePanel.close({ windowId: polaczenie.okno }).catch(() => {});
        } else {
          const wynik = await chrome.tabs.sendMessage(polaczenie.karta, { ...wiadomosc, kanal: "asystent-panel", typ: "akcja", sesja: polaczenie.sesja });
          if (generacja !== polaczenie.generacja) return;
          if (wynik?.blad) throw Object.assign(new Error(wynik.blad), { kod: wynik.kod });
          if (!wynik?.stan) throw new Error("Brak odpowiedzi kontrolera CRM.");
          polaczenie.kontekst = wynik.stan.kontekst;
          wyslij({ typ: "stan", karta: polaczenie.karta, ...wynik.stan, zakonczono: wiadomosc.numer });
        }
      }
    } catch (blad) { wyslij({ typ: "blad", kod: blad.kod || "COMMAND_REJECTED", tekst: blad.message, zakonczono: wiadomosc?.numer }); }
    finally { polaczenie.zajety = false; }
  });
  port.onDisconnect.addListener(() => {
    polaczeniaPanelu.delete(polaczenie);
    if (polaczenie.karta !== null) void chrome.tabs.sendMessage(polaczenie.karta, { kanal: "asystent-panel", typ: "rozlaczono", sesja: polaczenie.sesja }).catch(() => {});
  });
});

chrome.tabs.onActivated?.addListener(({ windowId }) => {
  for (const polaczenie of polaczeniaPanelu) if (polaczenie.okno === windowId) {
    polaczenie.uniewaznij("Zmieniono aktywną kartę. Sprawdzanie kontekstu…", "CONNECTION_PENDING");
    void polaczenie.odswiez();
  }
});
chrome.tabs.onUpdated?.addListener((karta, zmiany) => {
  if (zmiany.status !== "loading") return;
  for (const polaczenie of polaczeniaPanelu) if (polaczenie.karta === karta) polaczenie.uniewaznij("Strona jest przeładowywana. Poczekaj na połączenie.", "CONNECTION_PENDING");
});
chrome.tabs.onRemoved?.addListener(karta => {
  for (const polaczenie of polaczeniaPanelu) if (polaczenie.karta === karta) polaczenie.uniewaznij("Karta CRM została zamknięta.");
});
