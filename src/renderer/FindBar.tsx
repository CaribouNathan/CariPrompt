/**
 * Barre de recherche et de remplacement de l'éditeur (⌘F).
 *
 * Elle s'ouvre au-dessus du texte sans le recouvrir. Les occurrences sont
 * surlignées dans l'éditeur lui-même, par l'API de surlignage du navigateur :
 * le contenu éditable n'est pas touché, le curseur ne bouge pas.
 */
import { useEffect, useMemo, useRef } from 'react';
import { findMatches } from './find';
import { IconChevronDown, IconChevronUp, IconClose } from './icons';
import { useStore } from './store';
import { useT } from './useT';

export function FindBar({ text }: { text: string }) {
  const t = useT();
  const query = useStore((s) => s.findQuery);
  const replacement = useStore((s) => s.findReplace);
  const index = useStore((s) => s.findIndex);
  const nonce = useStore((s) => s.findNonce);
  const st = useStore.getState();
  const input = useRef<HTMLInputElement>(null);

  const count = useMemo(() => findMatches(text, query).length, [text, query]);
  const shown = count ? Math.min(index, count - 1) + 1 : 0;

  // Chaque ⌘F reprend le champ, même quand la barre est déjà ouverte
  useEffect(() => {
    input.current?.focus();
    input.current?.select();
  }, [nonce]);

  const stop = (e: React.MouseEvent) => e.preventDefault();

  return (
    <div className="find-bar" role="search">
      <div className="find-row">
        <input
          ref={input}
          className="find-input"
          type="text"
          value={query}
          placeholder={t('findPlaceholder')}
          spellCheck={false}
          onChange={(e) => st.setFindQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); st.findStep(e.shiftKey ? -1 : 1); }
          }}
        />
        <span className={`find-count num${query && !count ? ' none' : ''}`}>
          {query ? (count ? `${shown} / ${count}` : t('findNone')) : ''}
        </span>
        <button type="button" className="mark-btn" title={t('findPrev')} aria-label={t('findPrev')}
          tabIndex={-1} disabled={!count} onMouseDown={stop} onClick={() => st.findStep(-1)}>
          <IconChevronUp size={14} />
        </button>
        <button type="button" className="mark-btn" title={t('findNext')} aria-label={t('findNext')}
          tabIndex={-1} disabled={!count} onMouseDown={stop} onClick={() => st.findStep(1)}>
          <IconChevronDown size={14} />
        </button>
        <button type="button" className="mark-btn" title={t('closeSheet')} aria-label={t('closeSheet')}
          tabIndex={-1} onMouseDown={stop} onClick={() => st.closeFind()}>
          <IconClose size={12} />
        </button>
      </div>
      <div className="find-row">
        <input
          className="find-input"
          type="text"
          value={replacement}
          placeholder={t('replacePlaceholder')}
          spellCheck={false}
          onChange={(e) => st.setFindReplace(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); st.replaceCurrent(); }
          }}
        />
        <button type="button" className="find-btn" disabled={!count} onMouseDown={stop} onClick={() => st.replaceCurrent()}>
          {t('replaceOne')}
        </button>
        <button type="button" className="find-btn" disabled={!count} onMouseDown={stop} onClick={() => st.replaceAll()}>
          {t('replaceAllBtn')}
        </button>
      </div>
    </div>
  );
}
