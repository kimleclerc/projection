import FranceShareTools from './FranceShareTools';
import EmbedCode from './lib/EmbedCode';
import type { Locale } from '../lib/fr-pres';
import type { ChancesCardInput } from '../lib/share/cards';

/*
 * Partage de la page des chances : lien, image (paysage, carré, story) dessinée
 * dans le navigateur avec les chiffres de la page, et code d'intégration.
 */
interface Props { locale: Locale; payload: ChancesCardInput; embedPath: string }

export default function FranceChancesShare({ locale, payload, embedPath }: Props) {
  return <div class="fcs">
    <FranceShareTools
      locale={locale}
      anchor="fr-chances"
      render={async (fmt) => {
        const { renderChancesPng } = await import('../lib/share/render-client');
        return renderChancesPng(fmt, locale, payload);
      }}
    />
    <EmbedCode locale={locale} embedPath={embedPath} height={720} />
  </div>;
}
