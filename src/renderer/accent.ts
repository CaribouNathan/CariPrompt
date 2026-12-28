/**
 * Couleur d'accent de l'interface.
 *
 * Standard Caribou Labs : des pastilles aux couleurs système de macOS — chacune
 * avec sa variante claire et sa variante sombre — et une couleur libre. Tout
 * passe par des variables CSS, posées sur la racine du document : `--accent`,
 * sa teinte de survol, la couleur de sélection, et `--on-accent`, la couleur du
 * texte posé sur l'accent (blanc, ou sombre quand l'accent est clair : un
 * libellé blanc sur du jaune ne se lit pas).
 */
import { ACCENTS, isHexColor, type AccentId } from '../shared/types';

const DARK = '(prefers-color-scheme: dark)';

/** Couleur effective d'un réglage d'accent, selon le thème */
export function accentHex(accent: string, dark: boolean): string {
  if (isHexColor(accent)) return accent.toLowerCase();
  const pair = ACCENTS[accent as AccentId] ?? ACCENTS.blue;
  return pair[dark ? 1 : 0];
}

/** Luminance relative (WCAG) d'une couleur « #rrggbb » */
export function luminance(hex: string): number {
  const ch = [1, 3, 5].map((i) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

/** Texte lisible sur l'accent : celui des deux qui contraste le plus */
export function onAccent(hex: string): string {
  const l = luminance(hex);
  const withWhite = 1.05 / (l + 0.05);
  const withDark = (l + 0.05) / (luminance('#1d1d1f') + 0.05);
  return withDark > withWhite ? '#1d1d1f' : '#ffffff';
}

let current = 'blue';
let listening = false;

function paint(): void {
  const dark = window.matchMedia(DARK).matches;
  const hex = accentHex(current, dark);
  const root = document.documentElement.style;
  root.setProperty('--accent', hex);
  root.setProperty('--accent-hover', `color-mix(in srgb, ${hex} 84%, ${dark ? '#ffffff' : '#000000'})`);
  root.setProperty('--selection', `color-mix(in srgb, ${hex} ${dark ? 28 : 14}%, transparent)`);
  root.setProperty('--on-accent', onAccent(hex));
}

/** Applique l'accent, et le réapplique quand le thème clair/sombre bascule */
export function applyAccent(accent: string): void {
  current = accent;
  if (!listening) {
    listening = true;
    window.matchMedia(DARK).addEventListener('change', paint);
  }
  paint();
}
