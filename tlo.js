"use strict";
chrome.runtime.onMessage.addListener((wiadomosc, nadawca, odpowiedz) => {
  if (wiadomosc?.akcja !== "otworzGeneratorProgramu" || nadawca.id !== chrome.runtime.id || !nadawca.tab) return;
  const adres = new URL(nadawca.url || nadawca.tab.url);
  if (adres.origin !== "https://crm-semper.pl" || !adres.pathname.startsWith("/cmr/wavepanel/")) return;
  chrome.tabs.create({ url: chrome.runtime.getURL("program-generator.html") })
    .then(() => odpowiedz({ otwarto: true })).catch(() => odpowiedz({ otwarto: false }));
  return true;
});
