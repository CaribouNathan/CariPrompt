// Page Réglages (standard Caribou Labs) : apparence, langue, accent, logo.
//   npm i -D playwright ; xvfb-run -a node tests/settings.mjs [dossier d'images] [dossier de captures]
import { _electron as electron } from 'playwright';
import { prepare, readSettings } from './profile.mjs';

const IMG = process.argv[2] ?? '/tmp/claude-0/s2211';
const SHOTS = process.argv[3] ?? null;
const restore = prepare('Un texte pour les réglages.');
const app = await electron.launch({ args: ['.', '--no-sandbox', '--disable-gpu'], cwd: process.cwd() });
const win = await app.firstWindow();
await win.waitForSelector('.editor-text');
await win.waitForTimeout(900);
const cssVar = (n) => win.evaluate((v) => getComputedStyle(document.documentElement).getPropertyValue(v).trim(), n);
const shot = async (name) => { if (SHOTS) await win.screenshot({ path: `${SHOTS}/${name}.png` }); };

const accent0 = await cssVar('--accent');
await win.keyboard.press('Control+,');
await win.waitForSelector('.settings-sheet');
await shot('reglages-clair');

// Accent : pastille, lisibilité du texte posé dessus, couleur libre
await win.locator('.accent-swatch').nth(1).click();      // violet
await win.waitForTimeout(150);
const purple = await cssVar('--accent');
await win.locator('.accent-swatch').nth(5).click();      // jaune
await win.waitForTimeout(150);
const yellow = await cssVar('--accent');
const onYellow = await cssVar('--on-accent');
const playBg = await win.evaluate(() => getComputedStyle(document.querySelector('.play-btn')).backgroundColor);
const playFg = await win.evaluate(() => getComputedStyle(document.querySelector('.play-btn')).color);
await shot('accent-jaune');
await win.locator('.accent-free input').evaluate((el) => {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  set.call(el, '#123456');
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
});
await win.waitForTimeout(200);
const free = await cssVar('--accent');
const onFree = await cssVar('--on-accent');

// Apparence
const theme = async (i) => { await win.locator('.settings-sheet .segmented button').nth(i).click(); await win.waitForTimeout(350); return app.evaluate(({ nativeTheme }) => nativeTheme.themeSource); };
const tDark = await theme(2);
// Sous xvfb le rendu ne suit pas le thème natif : on l'émule pour la capture
// et pour vérifier que l'accent prend bien sa variante sombre.
await win.emulateMedia({ colorScheme: 'dark' });
await win.locator('.accent-swatch').nth(0).click();
await win.waitForTimeout(200);
const blueDark = await cssVar('--accent');
await shot('reglages-sombre');
await win.emulateMedia({ colorScheme: 'light' });
await win.waitForTimeout(200);
const blueLight = await cssVar('--accent');
await win.locator('.accent-free input').evaluate((el) => {
  const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
  set.call(el, '#123456');
  el.dispatchEvent(new Event('input', { bubbles: true }));
});
const tLight = await theme(1);
const tSys = await theme(0);

// Langue : les cinq, sans chaîne oubliée dans la page
const langs = {};
for (const l of ['en', 'es', 'de', 'it', 'fr']) {
  await win.evaluate((x) => window.cari.setPrefs({ language: x }), l);
  await win.waitForTimeout(300);
  langs[l] = await win.locator('.settings-sheet').innerText();
}
await shot('reglages-fr');

// Logo : PNG, SVG, fichier illisible, retour à l'origine
const header = () => win.locator('.brand-logo').getAttribute('src');
const origin = await header();
await win.locator('.settings-sheet input[type=file]').setInputFiles(`${IMG}/logo.png`);
await win.waitForTimeout(500);
const png = await header();
const about = await win.locator('.settings-about img').getAttribute('src');
await shot('logo-change');
await win.locator('.settings-sheet input[type=file]').setInputFiles(`${IMG}/logo.svg`);
await win.waitForTimeout(500);
const svg = await header();
await win.locator('.settings-sheet input[type=file]').setInputFiles(`${IMG}/pas-une-image.png`);
await win.waitForTimeout(500);
const afterBad = await header();
const badNote = await win.locator('.settings-note.error').count();
await win.waitForTimeout(700);
const savedLogo = readSettings().logo ?? '';
await win.getByText('Revenir au logo d’origine').or(win.getByText("Revenir au logo d'origine")).click();
await win.waitForTimeout(400);
const reset = await header();

await win.keyboard.press('Escape');
await win.waitForTimeout(900);
const closed = await win.locator('.settings-sheet').count();
const saved = readSettings();
await app.close();
restore();

const raw = (s) => /\b(accent[A-Z]|settings[A-Z]|appLogo|changeLogo|resetLogo|logoNote|updatesSection|aboutLine)\b/.test(s);
const checks = [
  ['bleu système par défaut', accent0 === '#007aff' || accent0 === '#0a84ff'],
  ['une pastille change l’accent partout', purple !== accent0 && playBg.length > 0],
  ['sur un accent clair, le texte passe au sombre', yellow.startsWith('#ff') && onYellow === '#1d1d1f' && playFg === 'rgb(29, 29, 31)'],
  ['couleur libre appliquée, texte blanc dessus', free === '#123456' && onFree === '#ffffff'],
  ['apparence : sombre, clair, système', tDark === 'dark' && tLight === 'light' && tSys === 'system'],
  ['l’accent suit le thème : variante sombre, puis claire', blueDark === '#0a84ff' && blueLight === '#007aff'],
  ['cinq langues, titres traduits', langs.en.includes('Settings') && langs.es.includes('Ajustes') && langs.de.includes('Einstellungen') && langs.it.includes('Impostazioni') && langs.fr.includes('Réglages')],
  ['aucune clé de traduction à nu', !Object.values(langs).some(raw)],
  ['un PNG remplace le logo de l’en-tête et de la notice', png.startsWith('data:image/png') && png !== origin && about === png],
  ['un SVG aussi, ramené en PNG', svg.startsWith('data:image/png') && svg !== png],
  ['un fichier illisible est refusé, le logo reste', afterBad === svg && badNote === 1],
  ['le logo est enregistré', savedLogo === svg],
  ['retour au logo d’origine', reset === origin],
  ['Échap ferme la page', closed === 0],
  ['accent, logo et langue persistent', saved.accent === '#123456' && saved.logo === '' && saved.language === 'fr'],
  ['version et Caribou Labs dans la notice', /CariPrompt \d+\.\d+\.\d+/.test(langs.fr) && langs.fr.includes('Caribou Labs') && langs.fr.includes(String(new Date().getFullYear()))],
];
let bad = 0;
for (const [l, ok] of checks) { console.log(`${ok ? '✓' : '✗'} ${l}`); if (!ok) bad++; }
if (bad) console.log({ accent0, purple, yellow, onYellow, playBg, playFg, free, onFree, tDark, tLight, tSys, origin: origin?.slice(0, 40), png: png?.slice(0, 40), svg: svg?.slice(0, 40), badNote, reset: reset?.slice(0, 40), saved: { a: saved.accent, l: (saved.logo ?? '').slice(0, 20), lang: saved.language } });
process.exit(bad ? 1 : 0);
