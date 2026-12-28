/**
 * Recherche et remplacement, hors application.
 *   npm run test:find
 */
import { findMatches, fold, replaceMatches } from '../src/renderer/find';
import { remapMarks } from '../src/shared/marks';

const checks: [string, boolean][] = [];
const ok = (label: string, cond: boolean) => checks.push([label, cond]);

const text = 'Élève studieux, élevé au grain. Les ELEVES élèvent la voix.';
ok('le repli garde la longueur du texte', fold(text).length === text.length);
ok('casse et accents ignorés', findMatches(text, 'eleve').length === 4);
ok('les positions sont celles du texte d’origine',
  findMatches(text, 'eleve').every((m) => fold(text.slice(m.start, m.end)) === 'eleve'));
ok('terme vide : aucun résultat', findMatches(text, '').length === 0);
ok('pas de chevauchement', findMatches('aaaa', 'aa').length === 2);
ok('un terme avec accent trouve la forme sans accent', findMatches('eleve', 'ÉLÈVE').length === 1);
ok('recherche sur plusieurs mots et un retour à la ligne', findMatches('un\ndeux trois', 'deux trois').length === 1);
ok('caractères hors plan de base sans décalage',
  (() => { const t = 'a 😀 chat 😀 chat'; const m = findMatches(t, 'chat'); return m.length === 2 && t.slice(m[1].start, m[1].end) === 'chat'; })());

const one = findMatches('le chat et le chat', 'chat');
ok('remplacer une occurrence', replaceMatches('le chat et le chat', [one[0]], 'chien') === 'le chien et le chat');
ok('tout remplacer', replaceMatches('le chat et le chat', one, 'chien') === 'le chien et le chien');
ok('remplacer par rien supprime', replaceMatches('le chat', findMatches('le chat', ' chat'), '') === 'le');

// Les marques de style suivent le texte, remplacement par remplacement
const src = 'rouge chat bleu';
const marks = [{ start: 0, end: 5, color: '#f00' }, { start: 11, end: 15, color: '#00f' }];
const m = findMatches(src, 'chat')[0];
const out = replaceMatches(src, [m], 'hippopotame');
const moved = remapMarks(marks, src, out);
ok('la marque avant le remplacement ne bouge pas', moved[0].start === 0 && moved[0].end === 5);
ok('la marque après est décalée d’autant', out.slice(moved[1].start, moved[1].end) === 'bleu');

let bad = 0;
for (const [label, cond] of checks) { console.log(`${cond ? '✓' : '✗'} ${label}`); if (!cond) bad++; }
process.exit(bad ? 1 : 0);
