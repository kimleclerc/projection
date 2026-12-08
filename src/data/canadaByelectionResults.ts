// Résultats des partielles fédérales, par journée de scrutin puis par circonscription.
//
// Chiffres préliminaires d'Élections Canada (enr.elections.ca), relevés le
// 8 décembre 2026 à 1 h 25 HE après l'arrêt du collecteur Fastest Call. Les cinq
// premiers candidats seulement, dans l'ordre du dépouillement. Les bureaux
// manquants sont ceux qu'Élections Canada n'avait pas encore rapportés : la page
// affiche « 212/215 bureaux » plutôt que de prétendre un résultat complet.
// Le vainqueur est le premier de la liste ; aucun appel n'est recalculé ici.

export interface ByelectionCandidateResult {
  name: string;
  /** Code de parti fédéral (lib, con, ndp, bq, grn, ppc, other). */
  party: string;
  votes: number;
  pct: number;
}

export interface ByelectionRidingResult {
  polls: { reported: number; total: number };
  /** Page d'Élections Canada ; « {lang} » devient f ou e. */
  sourceUrl: string;
  candidates: ByelectionCandidateResult[];
}

export interface ByelectionDayResults {
  /** Relevé, ISO avec fuseau. */
  asOf: string;
  ridings: Record<string, ByelectionRidingResult>;
}

export const canadaByelectionResults: Record<string, ByelectionDayResults> = {
  '2026-12-07': {
    asOf: '2026-12-08T11:20:00-05:00',
    ridings: {
      '24065': {
        polls: { reported: 215, total: 215 },
        sourceUrl: 'https://enr.elections.ca/ElectoralDistricts.aspx?ed=2365&lang={lang}',
        candidates: [
          { name: 'Pierre Céré', party: 'ndp', votes: 15554, pct: 44.3 },
          { name: 'Jean-Sébastien Vallée', party: 'lib', votes: 9398, pct: 26.8 },
          { name: 'Alexandre Curzi', party: 'bq', votes: 8849, pct: 25.2 },
          { name: 'Osmar Llanos Martinez', party: 'con', votes: 573, pct: 1.6 },
          { name: 'Yahia Ghzala', party: 'grn', votes: 511, pct: 1.5 },
        ],
      },
      '24066': {
        polls: { reported: 232, total: 232 },
        sourceUrl: 'https://enr.elections.ca/ElectoralDistricts.aspx?ed=2366&lang={lang}',
        candidates: [
          { name: 'Chantal Soucy', party: 'lib', votes: 15832, pct: 47.3 },
          { name: 'Caroline Emond', party: 'bq', votes: 11667, pct: 34.9 },
          { name: 'Luc Brodeur-Jourdain', party: 'con', votes: 4834, pct: 14.5 },
          { name: 'Mathieu Boisvert', party: 'ndp', votes: 533, pct: 1.6 },
          { name: 'Martin Grenier', party: 'grn', votes: 463, pct: 1.4 },
        ],
      },
      '24037': {
        polls: { reported: 204, total: 204 },
        sourceUrl: 'https://enr.elections.ca/ElectoralDistricts.aspx?ed=2336&lang={lang}',
        candidates: [
          { name: 'Nimâ Machouf', party: 'ndp', votes: 11801, pct: 42.6 },
          { name: 'Guy Cormier', party: 'lib', votes: 10001, pct: 36.1 },
          { name: 'Zumretay Arkin', party: 'bq', votes: 4540, pct: 16.4 },
          { name: 'Mathieu Fournier', party: 'con', votes: 990, pct: 3.6 },
          { name: 'Chinook Blais-Leduc', party: 'fed_oth', votes: 124, pct: 0.4 },
        ],
      },
      '47014': {
        polls: { reported: 198, total: 198 },
        sourceUrl: 'https://enr.elections.ca/ElectoralDistricts.aspx?ed=2528&lang={lang}',
        candidates: [
          { name: 'Nelson Pohl', party: 'con', votes: 14580, pct: 62.6 },
          { name: 'Aaron Kienle', party: 'lib', votes: 6594, pct: 28.3 },
          { name: 'Tammy Bobyk-Jacquemart', party: 'ndp', votes: 1424, pct: 6.1 },
          { name: 'Valerie Brooks', party: 'grn', votes: 352, pct: 1.5 },
          { name: 'Dionne Fehler', party: 'ppc', votes: 221, pct: 0.9 },
        ],
      },
      '35015': {
        polls: { reported: 224, total: 225 },
        sourceUrl: 'https://enr.elections.ca/ElectoralDistricts.aspx?ed=2393&lang={lang}',
        candidates: [
          { name: 'Joy O’Donnell', party: 'lib', votes: 17592, pct: 44.5 },
          { name: 'Kevin Davis', party: 'con', votes: 13650, pct: 34.5 },
          { name: 'Dave Carrol', party: 'fed_oth', votes: 6254, pct: 15.8 },
          { name: 'Brad Ward', party: 'ndp', votes: 1189, pct: 3.0 },
          { name: 'Kathryn Kissinger', party: 'grn', votes: 389, pct: 1.0 },
        ],
      },
      '35095': {
        polls: { reported: 205, total: 205 },
        sourceUrl: 'https://enr.elections.ca/ElectoralDistricts.aspx?ed=2474&lang={lang}',
        candidates: [
          { name: 'James Li', party: 'lib', votes: 11299, pct: 73.0 },
          { name: 'Dameon Halstead', party: 'con', votes: 2596, pct: 16.8 },
          { name: 'Kingsley Kwok', party: 'ndp', votes: 1212, pct: 7.8 },
          { name: 'Victoria Drisana Jewt', party: 'grn', votes: 225, pct: 1.5 },
          { name: 'Ayub Sipra', party: 'fed_oth', votes: 154, pct: 1.0 },
        ],
      },
    },
  },
};
