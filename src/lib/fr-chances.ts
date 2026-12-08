/**
 * Présidentielle 2027 : lecture de web_data/france-presidential/chances.json et
 * chances_history.json (contrat du moteur, run_fr_pres_pipeline.py +
 * build_fr_pres_chances_history.py). Partagé par la page des chances, son
 * intégration et son image de partage, pour qu'ils disent les mêmes chiffres.
 *
 * Les chances sont agrégées sur les listes de candidats testées par les
 * instituts, chaque liste pesant le nombre de sondages récents qui l'ont testée.
 */
import { blocHex, type Locale } from './fr-pres';

export interface ChanceRow {
  id: string;
  name: string;
  shortName: string;
  bloc: string;
  color: string;
  pRunoff: number;
  pWin: number;
  pWinIfRunoff: number | null;
}

export interface HistorySeries {
  id: string;
  name: string;
  shortName: string;
  color: string;
  dashed: boolean;
  points: { date: string; p: number }[];
}

/** Bloc d'un candidat absent de la liste du jour (Bardella, Wauquiez…), lu dans son identifiant. */
function blocOfId(id: string): string {
  if (/^(rn|fn|far_right)_/.test(id)) return 'far_right';
  if (/^(lr|right)_/.test(id)) return 'right';
  if (id.startsWith('centre_')) return 'centre';
  if (id.startsWith('greens_')) return 'greens';
  if (id.startsWith('left_')) return 'left_social_dem';
  return 'other';
}

/** Une ligne par candidat qui atteint le second tour ou gagne au moins une fois sur 200. */
export function chanceRows(chances: any): ChanceRow[] {
  return ((chances?.candidates ?? []) as any[])
    .filter((c) => c.p_runoff >= 0.005 || c.p_win >= 0.005)
    .sort((a, b) => b.p_win - a.p_win || b.p_runoff - a.p_runoff)
    .map((c) => ({
      id: c.id,
      name: c.name,
      shortName: c.short_name ?? c.name,
      bloc: c.bloc,
      color: blocHex(c.bloc),
      pRunoff: c.p_runoff,
      pWin: c.p_win,
      pWinIfRunoff: c.p_win_if_runoff ?? null,
    }));
}

/**
 * Courbes de l'historique : les candidats qui ont dépassé `minPeak` chances de
 * gagner à un moment de la série. Deux candidats du même bloc partagent sa
 * couleur ; le second est tracé en tirets pour rester lisible.
 */
export function historySeries(history: any, chances: any, minPeak = 0.04): HistorySeries[] {
  const points = (history?.points ?? []) as any[];
  const names = (history?.candidates ?? {}) as Record<string, { name: string }>;
  const today = new Map(((chances?.candidates ?? []) as any[]).map((c) => [c.id, c]));
  const peak = new Map<string, number>();
  for (const p of points) for (const [id, v] of Object.entries(p.candidates ?? {}) as [string, any][]) {
    peak.set(id, Math.max(peak.get(id) ?? 0, v.p_win ?? 0));
  }
  const ids = [...peak].filter(([, v]) => v >= minPeak).sort((a, b) => b[1] - a[1]).map(([id]) => id);
  const seenBloc = new Set<string>();
  return ids.map((id) => {
    const bloc = today.get(id)?.bloc ?? blocOfId(id);
    const dashed = seenBloc.has(bloc);
    seenBloc.add(bloc);
    const name = today.get(id)?.name ?? names[id]?.name ?? id;
    return {
      id,
      name,
      // Nom court du moteur s'il est encore en lice, sinon le nom sans le prénom.
      shortName: today.get(id)?.short_name ?? name.split(' ').slice(1).join(' ') ?? name,
      color: blocHex(bloc),
      dashed,
      points: points
        .filter((p) => p.candidates?.[id])
        .map((p) => ({ date: p.date as string, p: p.candidates[id].p_win as number })),
    };
  });
}

/** Le duel le plus probable de chaque candidat contre le favori, et les autres duels fréquents. */
export function topDuels(chances: any, min = 0.01) {
  const byId = new Map(((chances?.candidates ?? []) as any[]).map((c) => [c.id, c]));
  return ((chances?.duels ?? []) as any[])
    .filter((d) => d.p_duel >= min)
    .sort((a, b) => b.p_duel - a.p_duel)
    .map((d) => {
      const left = byId.get(d.left);
      const right = byId.get(d.right);
      const leftWins = d.left_win_if_duel as number;
      const winner = leftWins >= 0.5 ? left : right;
      return {
        left: left?.name ?? d.left,
        right: right?.name ?? d.right,
        leftShort: left?.short_name ?? left?.name ?? d.left,
        rightShort: right?.short_name ?? right?.name ?? d.right,
        winnerShort: winner?.short_name ?? winner?.name ?? '',
        leftColor: blocHex(left?.bloc ?? 'other'),
        rightColor: blocHex(right?.bloc ?? 'other'),
        pDuel: d.p_duel as number,
        winner: winner?.name ?? '',
        winnerShare: leftWins >= 0.5 ? leftWins : 1 - leftWins,
        leftShare: d.left_share_mean as number,
        nPolls: d.n_runoff_polls as number,
      };
    });
}

/** Nombre de cas sur 100, à l'unité ; « moins de 1 » et « plus de 99 » aux bords. */
export function n100(p: number, locale: Locale, nf?: Intl.NumberFormat): string {
  // Même règle que ResultsTable (fmtChance) : la page, l'image et l'intégration disent le même chiffre.
  const v = p * 100;
  if (v > 0 && v < 1) return { fr: 'moins de 1', en: 'fewer than 1', es: 'menos de 1' }[locale];
  if (v > 99) return { fr: 'plus de 99', en: 'more than 99', es: 'más de 99' }[locale];
  return (nf ?? new Intl.NumberFormat(locale)).format(Math.round(v));
}

/** Le même, pour une colonne de tableau ou une image : « <1 », « >99 », sinon l'entier. */
export function short100(p: number): string {
  const v = p * 100;
  if (v > 0 && v < 1) return '<1';
  if (v > 99) return '>99';
  return String(Math.round(v));
}

export const CHANCES_PATHS: Record<Locale, string> = {
  fr: '/fr/france/presidentielle/chances/',
  en: '/en/france/presidential/chances/',
  es: '/es/france/presidencial/probabilidades/',
};
