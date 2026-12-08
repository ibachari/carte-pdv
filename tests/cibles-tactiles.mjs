// Garde-fou : chaque bouton de la carte doit mesurer au moins 44 px de haut
// (usage au doigt sur téléphone). À lancer avant chaque mise en ligne :
//   python3 -m http.server 8765 &   puis   node tests/cibles-tactiles.mjs http://localhost:8765/
// Rappel : index.html est régénéré chaque nuit par le script Apps Script (Code.js, buildHTML) ;
// toute modification de style doit être faite aux deux endroits.
import { createRequire } from "module";
const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require("playwright")); }
catch { ({ chromium } = require(process.env.HOME + "/identification-produits/node_modules/playwright")); }

const url = process.argv[2] || "http://localhost:8765/";
const MIN = 44;
const ecrans = [{ nom: "téléphone", width: 390, height: 844 }, { nom: "tablette", width: 820, height: 1180 }, { nom: "ordinateur", width: 1280, height: 800 }];
let browser;
try { browser = await chromium.launch(); }
catch { browser = await chromium.launch({ channel: "chrome" }); } // navigateur Playwright absent : Chrome installé
let echecs = 0;
for (const e of ecrans) {
  const page = await browser.newPage({ viewport: { width: e.width, height: e.height } });
  await page.goto(url, { waitUntil: "load" });
  await page.waitForSelector(".filter-btn");
  const trop = await page.$$eval(".filter-btn, .map-locate-btn", (els, MIN) => els
    .map(b => ({ t: (b.textContent || b.title).trim(), h: Math.round(b.getBoundingClientRect().height) }))
    .filter(x => x.h < MIN), MIN);
  const debord = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  if (trop.length) { echecs++; console.log(`ÉCHEC ${e.nom} : boutons < ${MIN} px`, trop); }
  if (debord) { echecs++; console.log(`ÉCHEC ${e.nom} : la page déborde en largeur`); }
  if (!trop.length && !debord) console.log(`OK ${e.nom} (${e.width} px)`);
  await page.close();
}
await browser.close();
process.exit(echecs ? 1 : 0);
