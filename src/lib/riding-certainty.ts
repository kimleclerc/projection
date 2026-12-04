/**
 * Un seul niveau de certitude par circonscription, partagé par la question,
 * le panneau de projection et le texte de lecture (docs/DESIGN.md § 7, fiche de
 * circonscription). Il se lit sur la probabilité affichée au lecteur, pas sur un
 * autre indicateur : « siège sûr » ne peut pas côtoyer « 70 % ».
 */
export type Certainty = 'tossup' | 'competitive' | 'safe';

export function certainty(p: { p_winner: number }): Certainty {
  if (p.p_winner < 0.6) return 'tossup';
  if (p.p_winner < 0.85) return 'competitive';
  return 'safe';
}

export const CERTAINTY_LABEL: Record<'en' | 'fr' | 'es', Record<Certainty, string>> = {
  en: { tossup: 'Toss-up', competitive: 'Competitive', safe: 'Safe seat' },
  fr: { tossup: 'Course serrée', competitive: 'Compétitif', safe: 'Siège sûr' },
  es: { tossup: 'Carrera reñida', competitive: 'Competitivo', safe: 'Escaño seguro' },
};

/**
 * Sous ce seuil, une page ne désigne PAS de favori : elle dit que la course est
 * trop serrée et montre les deux probabilités côte à côte. Plus strict que le
 * palier « Course serrée » (< 0,60), qui garde un meneur nommé : à 51 %, écrire
 * « X est favori » en dit plus que le modèle (paramètres et bruit du tirage
 * couvrent plusieurs points de probabilité). Posé le 2026-12-04 pour la
 * partielle de Saint-Hyacinthe—Bagot—Acton (Bloc 51 %, libéraux 49 %).
 */
export const NO_FAVOURITE_BELOW = 0.55;

export function noFavourite(p: number | null | undefined): boolean {
  return typeof p === 'number' && p < NO_FAVOURITE_BELOW;
}

export const NO_FAVOURITE_LABEL: Record<'en' | 'fr' | 'es', string> = {
  en: 'Too close to call',
  fr: 'Trop serré pour désigner un favori',
  es: 'Demasiado reñida para designar un favorito',
};
