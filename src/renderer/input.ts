import { SEEK_STEP, type ForwardedInput } from '../shared/types';
import { api, useStore } from './store';

const isTextField = (el: EventTarget | null): boolean => {
  if (!(el instanceof HTMLElement)) return false;
  if (el.isContentEditable || el.tagName === 'TEXTAREA') return true;
  if (el.tagName !== 'INPUT') return false;
  const type = (el as HTMLInputElement).type;
  return ['text', 'number', 'search', 'email', 'url'].includes(type);
};

/** Commande prompteur à partir d'une touche. Retourne true si la touche a été traitée. */
function handlePrompterKey(key: string, code: string, alt = false): boolean {
  const s = useStore.getState();
  switch (code) {
    // Télécommandes de présentation (PowerPoint)
    case 'PageDown': s.runClicker(s.settings.clickerNext); return true;
    case 'PageUp': s.runClicker(s.settings.clickerPrev); return true;
    case 'F5': if (!s.playback.isPlaying) s.play(); return true; // « démarrer le diaporama »
    case 'KeyB': case 'Period': case 'NumpadDecimal': s.toggleBlackout(); return true;
    // ⌥ + Espace : lecture / pause. Espace seul est absorbé, sans effet ni bip.
    case 'Space': if (alt) s.togglePlay(); return true;
    case 'ArrowDown': s.adjustSpeed(+1); return true;   // bas → plus vite
    case 'ArrowUp': s.adjustSpeed(-1); return true;     // haut → moins vite
    case 'ArrowLeft': s.seek(-SEEK_STEP); return true;
    case 'ArrowRight': s.seek(+SEEK_STEP); return true;
    case 'Home': s.jump(0); return true;
    case 'NumpadAdd': s.adjustFont(+1); return true;
    case 'NumpadSubtract': s.adjustFont(-1); return true;
    default: break;
  }
  if (key === '.' || key === 'b' || key === 'B') { s.toggleBlackout(); return true; }
  if (key === '+' || key === '=') { s.adjustFont(+1); return true; }
  if (key === '-' || key === '_') { s.adjustFont(-1); return true; }
  return false;
}

// MARK: - Molette

let accumulator = 0;
let lastStepAt = 0;

/** Valeur positive = geste physique vers le bas, quel que soit le réglage système */
function normalizeDelta(deltaY: number): number {
  const s = useStore.getState();
  let dy = s.info.platform === 'darwin' && s.info.naturalScroll ? -deltaY : deltaY;
  if (s.settings.invertScroll) dy = -dy;
  return dy;
}

/** Réglage de la vitesse par paliers */
function wheelSpeed(deltaY: number, deltaMode: number) {
  const dy = normalizeDelta(deltaY);
  const now = performance.now();
  let steps = 0;
  if (deltaMode !== 0 || Math.abs(dy) >= 50) {
    steps = Math.sign(dy);
    accumulator = 0;
  } else {
    if (now - lastStepAt > 400) accumulator = 0;
    accumulator += dy;
    if (Math.abs(accumulator) >= 30 && now - lastStepAt > 60) {
      steps = Math.sign(accumulator);
      accumulator = 0;
    }
  }
  if (steps !== 0) {
    lastStepAt = now;
    useStore.getState().adjustSpeed(steps);
  }
}

/** Navigation dans le texte : environ 3 secondes pour un cran de molette */
function wheelNavigate(deltaY: number, deltaMode: number) {
  const dy = normalizeDelta(deltaY);
  const pixels = deltaMode === 0 ? dy : dy * 40;
  useStore.getState().seek(pixels * 0.03);
}

// MARK: - Opérateur

export function installOperatorInput() {
  const isMac = useStore.getState().info.platform === 'darwin';

  window.addEventListener('keydown', (e) => {
    const s = useStore.getState();
    const editing = isTextField(e.target);
    const mod = isMac ? e.metaKey : e.ctrlKey;

    // ⌥ + Espace agit partout, y compris dans une zone de saisie :
    // le modificateur rend le geste volontaire, et empêche l'insertion
    // d'une espace insécable sur macOS ou l'ouverture du menu système sur Windows.
    if (e.code === 'Space' && e.altKey && !e.metaKey && !e.ctrlKey) {
      s.togglePlay();
      e.preventDefault();
      return;
    }

    if (mod && !e.altKey) {
      // Avec ⌃ enfoncé, macOS peut rendre un caractère de contrôle à la place
      // de la lettre : on retombe alors sur la touche physique.
      const k = /^[a-z]$/i.test(e.key) ? e.key.toLowerCase()
        : /^Key[A-Z]$/.test(e.code) ? e.code.slice(3).toLowerCase() : e.key.toLowerCase();
      // Second modificateur des raccourcis de l'application : ⌃ sur macOS
      // (⌘⌃F, ⌘⌃D…) depuis la 2.2.11, Maj ailleurs (Ctrl+Maj+F…). `plain` : le
      // raccourci simple, sans ce second modificateur.
      const second = isMac ? e.ctrlKey && !e.shiftKey : e.shiftKey;
      const plain = isMac ? !e.ctrlKey && !e.shiftKey : !e.shiftKey;
      let handled = true;
      if (k === 'n' && plain) s.createScript();
      else if (k === 'o' && plain) s.importDialog();
      else if (k === 'e' && second) { const c = s.current(); if (c) s.exportScript(c.id); }
      else if (k === 'd' && second) s.toggleOutput();
      else if (k === 'd' && plain && !editing) { const c = s.current(); if (c) s.duplicate(c.id); }
      else if (k === 'r' && plain) s.jump(0);
      else if (k === 's' && plain) s.saveProject();
      else if (k === 'o' && second) s.openProjectDialog();
      else if (k === 'f' && second) s.setFullscreen(!s.fullscreen);
      else if (k === 'f' && plain) s.openFind();
      else if (k === 'g' && s.findOpen && !(isMac && e.ctrlKey)) s.findStep(e.shiftKey ? -1 : 1);
      else if (k === 't' && second) s.toggleTracking();
      else if (k === 'r' && second) s.toggleRecording();
      else if (e.key === ',' && plain) s.setSettingsOpen(true);
      else if (k === 'z' && plain) s.undo();
      // Rétablir garde ⌘⇧Z : c'est la convention du système, pas un raccourci maison
      else if (k === 'z' && e.shiftKey && !(isMac && e.ctrlKey)) s.redo();
      else if (k === 'y' && !isMac) s.redo();
      else if (e.key === '/') s.setShortcutsOpen(!s.shortcutsOpen);
      else if (k === 'q' && !isMac) window.close();
      else handled = false;
      if (handled) { e.preventDefault(); return; }
      if (editing) return;                       // ⌘C, ⌘V, ⌘Z… dans les champs
      if (['c', 'v', 'x', 'a', 'w', 'm', 'h', 'q'].includes(k)) return; // rôles natifs
      e.preventDefault();
      return;
    }

    if (e.key === 'Escape') {
      if (s.shortcutsOpen) s.setShortcutsOpen(false);
      else if (s.settingsOpen) s.setSettingsOpen(false);
      else if (s.findOpen) s.closeFind();
      else if (editing) (e.target as HTMLElement).blur();
      else if (s.fullscreen) s.setFullscreen(false);
      e.preventDefault();
      return;
    }
    if (e.key === 'F11') {
      s.setFullscreen(!s.fullscreen);
      e.preventDefault();
      return;
    }
    if (editing) return;

    if (handlePrompterKey(e.key, e.code, e.altKey)) e.preventDefault();
    else if (e.key === 'Tab' || e.key === 'Enter') e.preventDefault();
  });

  window.addEventListener(
    'wheel',
    (e) => {
      const target = e.target as HTMLElement | null;
      // Zones à défilement natif : éditeur, liste des textes, réglages
      if (target?.closest('[data-scroll], textarea, select, .editor-text')) return;
      e.preventDefault();
      const overPreview = !!target?.closest('[data-prompter-wheel]');
      const mode = useStore.getState().settings.wheelPreview;
      // ⌥ inverse l'action réglée
      const navigate = overPreview && ((mode === 'navigate') !== e.altKey);
      if (navigate) wheelNavigate(e.deltaY, e.deltaMode);
      else wheelSpeed(e.deltaY, e.deltaMode);
    },
    { passive: false },
  );

  // Évite qu'un clic laisse le focus sur un bouton ou un curseur (Espace le réactiverait)
  window.addEventListener('pointerup', () => {
    const a = document.activeElement as HTMLElement | null;
    if (a && !isTextField(a) && a !== document.body) a.blur();
  });

  // Entrées reçues de la fenêtre de sortie
  api.onOutputInput((input: ForwardedInput) => {
    if (input.kind === 'key') handlePrompterKey(input.key ?? '', input.code ?? '', !!input.alt);
    else wheelSpeed(input.deltaY ?? 0, input.deltaMode ?? 0);
  });

  api.onMenu((cmd) => {
    const s = useStore.getState();
    const c = s.current();
    switch (cmd) {
      case 'new': s.createScript(); break;
      case 'import': s.importDialog(); break;
      case 'export': if (c) s.exportScript(c.id); break;
      case 'duplicate': if (c) s.duplicate(c.id); break;
      case 'rewind': s.jump(0); break;
      case 'toggleOutput': s.toggleOutput(); break;
      case 'togglePlay': s.togglePlay(); break;
      case 'saveProject': s.saveProject(); break;
      case 'openProject': s.openProjectDialog(); break;
      case 'toggleFullscreen': s.setFullscreen(!s.fullscreen); break;
      case 'toggleTracking': s.toggleTracking(); break;
      case 'toggleRecording': s.toggleRecording(); break;
      // Vérification au lancement : l'interrupteur vit dans le menu ☰ depuis la
      // 2.2.8, le pied du panneau de réglages ayant disparu.
      case 'openSettings': s.setSettingsOpen(true); break;
      case 'find': s.openFind(); break;
      case 'toggleUpdateCheck': s.setSetting('updateCheck', !s.settings.updateCheck); break;
    }
  });
}

// MARK: - Sortie

export function installOutputInput() {
  window.addEventListener('keydown', (e) => {
    e.preventDefault();
    api.forwardInput({ kind: 'key', key: e.key, code: e.code, alt: e.altKey });
  });
  window.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      api.forwardInput({ kind: 'wheel', deltaY: e.deltaY, deltaMode: e.deltaMode });
    },
    { passive: false },
  );
}
