/**
 * Recherche dans le texte d'un script (⌘F).
 *
 * La comparaison ignore la casse et les accents : on cherche « eleve » et on
 * trouve « Élève ». Le texte est replié caractère par caractère, sans jamais en
 * changer la longueur, pour que les positions trouvées restent celles du texte
 * d'origine — c'est sur elles que portent le surlignage et le remplacement.
 */

/** Un caractère, sans casse ni accent, toujours sur une seule unité */
function foldChar(c: string): string {
  const base = c.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
  return base.length === 1 ? base : c.toLowerCase().length === 1 ? c.toLowerCase() : c;
}

/** Texte replié, de même longueur que l'original */
export function fold(text: string): string {
  let out = '';
  for (let i = 0; i < text.length; i++) out += foldChar(text[i]);
  return out;
}

export interface Match {
  start: number;
  end: number;
}

/** Occurrences de `query` dans `text`, sans chevauchement, dans l'ordre */
export function findMatches(text: string, query: string): Match[] {
  const q = fold(query);
  if (!q) return [];
  const hay = fold(text);
  const out: Match[] = [];
  let from = 0;
  for (;;) {
    const i = hay.indexOf(q, from);
    if (i < 0) break;
    out.push({ start: i, end: i + q.length });
    from = i + q.length;
  }
  return out;
}

/** Indice de la première occurrence à partir d'une position du texte */
export function matchFrom(matches: Match[], offset: number): number {
  const i = matches.findIndex((m) => m.end > offset);
  return i < 0 ? 0 : i;
}

/**
 * Texte après remplacement des occurrences données.
 * Rend aussi, pour chaque remplacement, la plage qu'il occupe dans le nouveau
 * texte : le report des marques de style se fait remplacement par remplacement.
 */
export function replaceMatches(text: string, matches: Match[], replacement: string): string {
  let out = '';
  let at = 0;
  for (const m of matches) {
    out += text.slice(at, m.start) + replacement;
    at = m.end;
  }
  return out + text.slice(at);
}
