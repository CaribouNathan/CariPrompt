// Recherche et remplacement dans l'éditeur (⌘F / Ctrl+F).
//   npm i -D playwright ; xvfb-run -a node tests/find-ui.mjs
import { _electron as electron } from 'playwright';
import { prepare } from './profile.mjs';

const TEXT = 'Le chat dort. Le Chat mange.\nUn châton joue avec le chat du voisin.';
const restore = prepare(TEXT);
const app = await electron.launch({ args: ['.', '--no-sandbox', '--disable-gpu'], cwd: process.cwd() });
const win = await app.firstWindow();
await win.waitForSelector('.editor-text');
await win.waitForTimeout(1000);

const text = () => win.evaluate(() => document.querySelector('.editor-text').innerText);
const highlights = () => win.evaluate(() => ({
  all: CSS.highlights.get('find')?.size ?? 0, cur: CSS.highlights.get('find-current')?.size ?? 0,
}));
const count = () => win.locator('.find-count').textContent();

const closedAtStart = await win.locator('.find-bar').count();
await win.keyboard.press('Control+f');
await win.waitForSelector('.find-bar');
const focused = await win.evaluate(() => document.activeElement?.classList.contains('find-input'));

await win.keyboard.type('chat');
await win.waitForTimeout(250);
const c1 = await count();
const h1 = await highlights();

await win.keyboard.press('Enter');
await win.waitForTimeout(150);
const c2 = await count();
await win.keyboard.press('Shift+Enter');
await win.keyboard.press('Shift+Enter');
await win.waitForTimeout(150);
const c3 = await count();          // retour en boucle sur la dernière

// Remplacer l'occurrence courante (la dernière), puis tout le reste
await win.locator('.find-row').nth(1).locator('.find-input').fill('chien');
await win.locator('.find-btn').nth(0).click();
await win.waitForTimeout(250);
const afterOne = await text();
const c4 = await count();
await win.locator('.find-btn').nth(1).click();
await win.waitForTimeout(300);
const afterAll = await text();
const c5 = await count();

// Annuler : une étape par remplacement
await win.locator('.editor-text').click();
await win.keyboard.press('Control+z');
await win.waitForTimeout(250);
const undo1 = await text();
await win.keyboard.press('Control+z');
await win.waitForTimeout(250);
const undo2 = await text();

// ⌘F reprend le champ ; Échap ferme et efface le surlignage
await win.keyboard.press('Control+f');
await win.waitForTimeout(150);
const refocus = await win.evaluate(() => document.activeElement?.classList.contains('find-input'));
await win.keyboard.press('Escape');
await win.waitForTimeout(200);
const closed = await win.locator('.find-bar').count();
const hEnd = await highlights();

await app.close();
restore();

const norm = (s) => s.replace(/\n+$/, '');
const checks = [
  ['la barre est fermée au départ', closedAtStart === 0],
  ['Ctrl/⌘ F ouvre la barre et prend le champ', focused === true],
  ['quatre occurrences, casse et accent ignorés', c1.trim() === '1 / 4'],
  ['toutes surlignées, une seule comme courante', h1.all === 3 && h1.cur === 1],
  ['Entrée passe à la suivante', c2.trim() === '2 / 4'],
  ['Maj+Entrée revient, en boucle', c3.trim() === '4 / 4'],
  ['Remplacer ne touche que l’occurrence courante', norm(afterOne) === 'Le chat dort. Le Chat mange.\nUn châton joue avec le chien du voisin.' && c4.trim().endsWith('/ 3')],
  ['Tout remplacer traite le reste', norm(afterAll) === 'Le chien dort. Le chien mange.\nUn chienon joue avec le chien du voisin.' && c5.trim() !== '' && !/\d/.test(c5)],
  ['Annuler défait « tout remplacer » d’un coup', norm(undo1) === norm(afterOne)],
  ['Annuler encore rend le texte d’origine', norm(undo2) === TEXT],
  ['un second ⌘F reprend le champ', refocus === true],
  ['Échap ferme la barre et retire le surlignage', closed === 0 && hEnd.all === 0 && hEnd.cur === 0],
];
let bad = 0;
for (const [l, ok] of checks) { console.log(`${ok ? '✓' : '✗'} ${l}`); if (!ok) bad++; }
if (bad) console.log({ c1, h1, c2, c3, c4, c5, afterOne, afterAll, undo1, undo2 });
process.exit(bad ? 1 : 0);
