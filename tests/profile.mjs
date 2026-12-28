// Profil préparé pour les épreuves : un seul texte connu, réglages par défaut.
// Le profil courant est sauvegardé et rendu à la fin par restore().
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';

const DIR = path.join(homedir(), '.config', 'CariPrompt');
const FILES = ['scripts.json', 'settings.json'].map((f) => path.join(DIR, f));

export function prepare(text, settings = {}) {
  mkdirSync(DIR, { recursive: true });
  const backup = {};
  for (const f of FILES) if (existsSync(f)) backup[f] = readFileSync(f);
  const at = '2026-01-01T10:00:00.000Z';
  writeFileSync(FILES[0], JSON.stringify([{
    id: 'epreuve', title: 'Épreuve', text, speed: 35, targetDuration: 0, targetEnabled: false,
    marks: [], wordCount: text.split(/\s+/).length, createdAt: at, updatedAt: '2026-02-02T10:00:00.000Z',
  }]));
  writeFileSync(FILES[1], JSON.stringify({ seedVersion: 99, language: 'fr', selectedScriptId: 'epreuve', ...settings }));
  return () => { for (const [f, buf] of Object.entries(backup)) writeFileSync(f, buf); };
}

export const readSettings = () => JSON.parse(readFileSync(FILES[1], 'utf8'));
