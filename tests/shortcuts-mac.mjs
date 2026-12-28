// Raccourcis macOS : ⌘⌃ remplace ⌘⇧ depuis la 2.2.11.
// L'épreuve tourne sous Linux : on fait croire à l'interface qu'elle est sur
// macOS, puis on lui envoie les vraies combinaisons de touches.
//   npm i -D playwright ; xvfb-run -a node tests/shortcuts-mac.mjs
import { _electron as electron } from 'playwright';
import { prepare } from './profile.mjs';

const restore = prepare('Un texte pour les raccourcis.');
const app = await electron.launch({ args: ['.', '--no-sandbox', '--disable-gpu'], cwd: process.cwd() });
const win = await app.firstWindow();
await win.waitForSelector('.editor-text');
await app.evaluate(({ ipcMain, app: a }) => {
  ipcMain.removeHandler('app:info');
  ipcMain.handle('app:info', () => ({ version: a.getVersion(), platform: 'darwin' }));
});
await win.reload();
await win.waitForSelector('.editor-text');
await win.waitForTimeout(1000);

const full = () => win.locator('.fullscreen-view, .fullscreen').count();
const press = async (combo) => { await win.keyboard.press(combo); await win.waitForTimeout(350); };

await win.locator('.titlebar').click({ position: { x: 300, y: 10 } }).catch(() => {});
const f0 = await full();
await press('Meta+Shift+f');             // l'ancien raccourci ne doit plus rien faire
const fOld = await full();
await press('Meta+Control+f');           // le nouveau ouvre le plein écran du prompteur
const fNew = await full();
await press('Meta+Control+f');
const fBack = await full();

await press('Meta+f');                   // ⌘F seul : la recherche, pas le plein écran
const find = await win.locator('.find-bar').count();
const fAfterFind = await full();
await press('Escape');

await press('Meta+,');
const settings = await win.locator('.settings-sheet').count();
await press('Escape');

// Rétablir garde ⌘⇧Z
await win.locator('.editor-text').click();
await win.keyboard.type(' Ajout.');
await win.waitForTimeout(700);
const typed = await win.evaluate(() => document.querySelector('.editor-text').innerText);
await press('Meta+z');
const undone = await win.evaluate(() => document.querySelector('.editor-text').innerText);
await press('Meta+Shift+z');
const redone = await win.evaluate(() => document.querySelector('.editor-text').innerText);

// Ce que l'interface annonce
const titles = await win.evaluate(() => [...document.querySelectorAll('[title]')].map((e) => e.getAttribute('title')).join('\n'));
await press('Meta+/');
const sheet = await win.locator('.shortcuts-sheet').innerText();
await app.close();
restore();

const checks = [
  ['⌘⇧F ne déclenche plus le plein écran', f0 === 0 && fOld === 0],
  ['⌘⌃F ouvre le plein écran du prompteur', fNew > 0],
  ['⌘⌃F le referme', fBack === 0],
  ['⌘F ouvre la recherche, sans plein écran', find === 1 && fAfterFind === 0],
  ['⌘, ouvre les réglages', settings === 1],
  ['⌘Z annule, ⌘⇧Z rétablit toujours', undone !== typed && redone === typed],
  ['les infobulles annoncent ⌘⌃D, ⌘⌃F, ⌘⌃T et ⌘⌃R', ['⌘⌃D', '⌘⌃F', '⌘⌃T', '⌘⌃R'].every((k) => titles.includes(k))],
  ['plus aucune infobulle en ⌘⇧ hors « rétablir »', !/⌘⇧[^Z]/.test(titles)],
  ['la feuille des raccourcis liste ⌘⌃F, ⌘⌃D, ⌘⌃T, ⌘⌃R, ⌘⌃O, ⌘⌃E', ['⌘⌃F', '⌘⌃D', '⌘⌃T', '⌘⌃R', '⌘⌃O', '⌘⌃E'].every((k) => sheet.includes(k))],
  ['elle liste aussi ⌘F et ⌘,', sheet.includes('⌘F') && sheet.includes('⌘,')],
];
let bad = 0;
for (const [l, ok] of checks) { console.log(`${ok ? '✓' : '✗'} ${l}`); if (!ok) bad++; }
if (bad) console.log({ f0, fOld, fNew, fBack, find, settings, typed, undone, redone, sheet });
process.exit(bad ? 1 : 0);
