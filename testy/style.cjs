"use strict";
// Atrapa lokalnego odczytu arkuszy service workera dla testów samego DOM.
const pliki = require("node:fs");
const sciezka = require("node:path");
const styl = ["system-wizualny.css", "panel.css"].map(plik => pliki.readFileSync(sciezka.join(__dirname, "..", plik), "utf8")).join("\n");
module.exports = async strona => {
  // Atrapy DOM ładują te same zależności parsera, które manifest zapewnia rozszerzeniu MV3.
  for (const nazwa of ["slowniki-pesel-dane.js", "slowniki-pesel.js"]) await strona.addScriptTag({ path: sciezka.join(__dirname, "..", nazwa) });
  return strona.evaluate(styl => {
  globalThis.chrome.runtime ??= {};
  const wyslij = chrome.runtime.sendMessage?.bind(chrome.runtime);
  chrome.runtime.sendMessage = wiadomosc => wiadomosc.kanal === "asystent-panel" && wiadomosc.typ === "style" ? Promise.resolve({ styl }) : wyslij?.(wiadomosc);
  }, styl);
};
