import { useEffect, useState } from 'preact/hooks';
import CopyLink, { injectStyles } from './CopyLink';

/* PageShareLinks — partager le lien d'une page (ou d'un module, par ancre) :
 * copier, X, Facebook, LinkedIn, et la feuille de partage du téléphone quand
 * elle existe. Les liens d'intention sont construits au clic, sur l'URL
 * courante, pour ne jamais figer une adresse au build.
 */

interface Props {
  locale: 'fr' | 'en' | 'es';
  /** Texte proposé avec le lien (X, feuille de partage). */
  text: string;
  /** Ancre du module ciblé, sans « # ». */
  anchor?: string;
}

const LABELS = {
  group: { fr: 'Partager les résultats', en: 'Share the results', es: 'Compartir los resultados' },
  share: { fr: 'Partager', en: 'Share', es: 'Compartir' },
  shared: { fr: 'Partagé', en: 'Shared', es: 'Compartido' },
} as const;

export default function PageShareLinks({ locale, text, anchor }: Props) {
  const [canShare, setCanShare] = useState(false);
  const [shared, setShared] = useState(false);

  useEffect(() => {
    injectStyles();
    setCanShare(typeof navigator.share === 'function');
  }, []);

  const pageUrl = () => {
    const url = new URL(window.location.href);
    url.search = '';
    url.hash = anchor ?? '';
    return url.toString();
  };

  const open = (build: (url: string) => string) => (event: MouseEvent) => {
    event.preventDefault();
    window.open(build(pageUrl()), '_blank', 'noopener,noreferrer');
  };
  const x = (url: string) => {
    const intent = new URL('https://x.com/intent/post');
    intent.searchParams.set('text', text);
    intent.searchParams.set('url', url);
    intent.searchParams.set('via', 'kimleclerc');
    return intent.toString();
  };
  const facebook = (url: string) => `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
  const linkedin = (url: string) => `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;

  const share = async () => {
    try {
      await navigator.share({ title: text, text, url: pageUrl() });
      setShared(true);
      setTimeout(() => setShared(false), 2000);
    } catch (error) {
      if ((error as DOMException).name !== 'AbortError') throw error;
    }
  };

  const track = (target: string) => ({ 'data-analytics-event': 'share_click', 'data-analytics-kind': 'page', 'data-analytics-target': target });

  return (
    <div class="page-share" role="group" aria-label={LABELS.group[locale]}>
      {canShare && (
        <button type="button" class={`copy-link${shared ? ' is-copied' : ''}`} onClick={share} aria-live="polite" {...track('native')}>
          {shared ? LABELS.shared[locale] : LABELS.share[locale]}
        </button>
      )}
      <CopyLink locale={locale} anchor={anchor} />
      <a class="copy-link" href="https://x.com/intent/post" onClick={open(x)} rel="noopener" {...track('x')}>𝕏</a>
      <a class="copy-link" href="https://www.facebook.com/sharer/sharer.php" onClick={open(facebook)} rel="noopener" {...track('facebook')}>Facebook</a>
      <a class="copy-link" href="https://www.linkedin.com/sharing/share-offsite/" onClick={open(linkedin)} rel="noopener" {...track('linkedin')}>LinkedIn</a>
    </div>
  );
}
