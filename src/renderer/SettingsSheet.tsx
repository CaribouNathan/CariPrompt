/**
 * Page Réglages (⌘,) — standard Caribou Labs.
 *
 * Elle réunit ce qui tient à l'application plutôt qu'au texte en cours :
 * apparence, langue, couleur d'accent, logo, mises à jour, et la notice de
 * version. Apparence et langue vivaient dans les menus ; l'interrupteur de mise
 * à jour, dans le menu ☰. Tout est ici, et nulle part en double.
 */
import { useRef, useState } from 'react';
import iconUrl from '../../build/icons/64x64.png';
import { LANGUAGES, type Lang, type ThemeMode } from '../shared/i18n';
import { ACCENT_IDS, ACCENTS, isHexColor, type AccentId } from '../shared/types';
import { accentHex } from './accent';
import { IconCheck, IconGear } from './icons';
import { api, useStore } from './store';
import { useT } from './useT';
import { ChoiceButton, Segmented, Toggle } from './widgets';
import type { StringKey } from '../shared/i18n';

const RELEASES_URL = 'https://github.com/CaribouNathan/CariPrompt/releases';
const LOGO_SIZE = 256;

const ACCENT_LABEL: Record<AccentId, StringKey> = {
  blue: 'accentBlue', purple: 'accentPurple', pink: 'accentPink', red: 'accentRed',
  orange: 'accentOrange', yellow: 'accentYellow', green: 'accentGreen', graphite: 'accentGraphite',
};

/**
 * Ramène une image choisie par l'utilisateur à un PNG carré de 256 points.
 * PNG, JPG et SVG passent par le même chemin : dessinés dans un canevas, centrés,
 * sans déformation. Le résultat est petit, et d'un seul format pour le reste de
 * l'application — en-tête, page Réglages, icône du Dock ou de la fenêtre.
 */
function toLogo(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('lecture'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('image'));
      img.onload = () => {
        const w = img.naturalWidth || LOGO_SIZE;
        const h = img.naturalHeight || LOGO_SIZE;
        const scale = Math.min(LOGO_SIZE / w, LOGO_SIZE / h);
        const canvas = document.createElement('canvas');
        canvas.width = LOGO_SIZE;
        canvas.height = LOGO_SIZE;
        const ctx = canvas.getContext('2d');
        if (!ctx) { reject(new Error('canevas')); return; }
        ctx.imageSmoothingQuality = 'high';
        ctx.drawImage(img, (LOGO_SIZE - w * scale) / 2, (LOGO_SIZE - h * scale) / 2, w * scale, h * scale);
        resolve(canvas.toDataURL('image/png'));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function SettingsSheet() {
  const t = useT();
  const st = useStore.getState();
  const theme = useStore((s) => s.settings.theme);
  const language = useStore((s) => s.settings.language);
  const accent = useStore((s) => s.settings.accent);
  const logo = useStore((s) => s.settings.logo);
  const updateCheck = useStore((s) => s.settings.updateCheck);
  const version = useStore((s) => s.info.version);
  const update = useStore((s) => s.update);
  const fileInput = useRef<HTMLInputElement>(null);
  const [logoError, setLogoError] = useState(false);
  const dark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const custom = isHexColor(accent);
  const close = () => st.setSettingsOpen(false);

  const pickLogo = async (file: File | undefined) => {
    if (!file) return;
    try {
      st.setLogo(await toLogo(file));
      setLogoError(false);
    } catch {
      setLogoError(true);
    }
  };

  return (
    <div className="modal-backdrop" onMouseDown={close}>
      <div className="modal settings-sheet" role="dialog" aria-label={t('settingsTitle')} onMouseDown={(e) => e.stopPropagation()}>
        <h4><IconGear size={15} />{t('settingsTitle')}</h4>

        <div className="settings-body" data-scroll>
          <section className="settings-card">
            <div className="settings-row">
              <span>{t('appearance')}</span>
              <Segmented
                value={theme}
                options={[
                  { value: 'system' as ThemeMode, label: t('themeSystem') },
                  { value: 'light' as ThemeMode, label: t('themeLight') },
                  { value: 'dark' as ThemeMode, label: t('themeDark') },
                ]}
                onChange={(v) => api.setPrefs({ theme: v })}
              />
            </div>
            <div className="settings-row">
              <span>{t('language')}</span>
              <ChoiceButton
                value={language}
                options={LANGUAGES.map((l) => ({ id: l.id, label: l.name }))}
                onChange={(id) => api.setPrefs({ language: id as Lang })}
              />
            </div>
          </section>

          <section className="settings-card">
            <div className="settings-row stacked">
              <span>{t('accentColor')}</span>
              <div className="accent-swatches">
                {ACCENT_IDS.map((id) => (
                  <button
                    key={id}
                    type="button"
                    className={`accent-swatch${accent === id ? ' on' : ''}`}
                    style={{ background: ACCENTS[id][dark ? 1 : 0] }}
                    title={t(ACCENT_LABEL[id])}
                    aria-label={t(ACCENT_LABEL[id])}
                    aria-pressed={accent === id}
                    onClick={() => st.setSetting('accent', id)}
                  >
                    {accent === id && <IconCheck size={12} />}
                  </button>
                ))}
                <label className={`accent-swatch accent-free${custom ? ' on' : ''}`} title={t('accentCustom')}>
                  <input
                    type="color"
                    aria-label={t('accentCustom')}
                    value={accentHex(accent, dark)}
                    onChange={(e) => st.setSetting('accent', e.target.value)}
                  />
                  {custom && <IconCheck size={12} />}
                </label>
              </div>
            </div>
          </section>

          <section className="settings-card">
            <div className="settings-row">
              <span className="logo-line">
                <img className="logo-preview" src={logo || iconUrl} alt="" width={40} height={40} draggable={false} />
                {t('appLogo')}
              </span>
              <span className="settings-actions">
                <button type="button" className="find-btn" onClick={() => fileInput.current?.click()}>
                  {t('changeLogo')}
                </button>
                <input
                  ref={fileInput}
                  type="file"
                  accept="image/png,image/jpeg,image/svg+xml,.png,.jpg,.jpeg,.svg"
                  hidden
                  onChange={(e) => { pickLogo(e.target.files?.[0]); e.target.value = ''; }}
                />
              </span>
            </div>
            {logo && (
              <div className="settings-row">
                <span />
                <button type="button" className="link-btn" onClick={() => { st.setLogo(''); setLogoError(false); }}>
                  {t('resetLogo')}
                </button>
              </div>
            )}
            <p className={`settings-note${logoError ? ' error' : ''}`}>{logoError ? t('logoInvalid') : t('logoNote')}</p>
          </section>

          <section className="settings-card">
            <div className="settings-row">
              <span>{t('updateAtLaunch')}</span>
              <Toggle checked={updateCheck} onChange={(v) => st.setSetting('updateCheck', v)} />
            </div>
            <div className="settings-row">
              <span className={update?.newer ? 'update-new' : undefined}>
                {update?.newer ? t('updateAvailable', { version: update.version }) : `CariPrompt ${version}`}
              </span>
              <button type="button" className="link-btn" onClick={() => api.openLink(RELEASES_URL)}>
                {t('updatePage')}
              </button>
            </div>
          </section>

          <section className="settings-about">
            <img src={logo || iconUrl} alt="" width={44} height={44} draggable={false} />
            <div>
              <strong>CariPrompt {version}</strong>
              <span>{t('aboutLine')}</span>
              <span>Caribou Labs · {new Date().getFullYear()}</span>
            </div>
          </section>
        </div>

        <div className="modal-actions">
          <button type="button" className="push-btn" onClick={close}>{t('closeSheet')}</button>
        </div>
      </div>
    </div>
  );
}
