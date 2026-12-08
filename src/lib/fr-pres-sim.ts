/* Simulateur de la présidentielle 2027 : types et calcul.
 *
 * Rejoue l'étape de simulation du moteur (models, run_fr_pres_pipeline.py,
 * mode mutualisé) à partir du bloc `simulator` exporté par le même run.
 * La spécification est l'algorithme `fr_pres_sim_v1` décrit dans le contrat ;
 * si le moteur change son calcul, il change le nom de l'algorithme et ce
 * module refuse le bloc au lieu de calculer faux.
 *
 * Ce n'est pas le modèle : aucune estimation n'est refaite ici. Au repos, la
 * page affiche les chiffres publiés, pas ceux de ce module.
 */
import { Rng } from './fr-pres-sim-rng.ts';

export const SIM_ALGORITHM = 'fr_pres_sim_v1';
export const SIM_SCHEMA_MAJOR = 1;
/** Ordre des étapes du second tour annoncé par le bloc (champ runoff.order). */
export const SIM_RUNOFF_ORDER = 'blend, noise, clip, rn_shift, clip';

export type TransferRow = [number, number, number, number, number] | null;

export interface SimCandidate {
  id: string;
  short_id: string;
  bloc: string;
  mean: number;
  sd: number;
  sd_now: number | null;
  /** Candidat FN/RN (Le Pen, Bardella), visé par la correction du second tour. Absent : préfixe rn_ ou fn_ (règle du moteur). */
  rn?: boolean;
  published: { p_runoff: number; p_win: number };
}

export interface SimDuel {
  left: string;
  right: string;
  poll: { left_expressed: number; blend: number; n_polls: number } | null;
  /** Une ligne par candidat de la liste, dans l'ordre de `candidates`. */
  transfers: TransferRow[];
}

export interface SimLineup {
  id: string;
  label: string;
  /** Poids de la liste dans l'agrégat des chances (pour information). */
  weight?: number;
  /** Liste dérivée d'une liste sondée par le retrait d'un candidat. */
  derived_from?: string;
  candidates: SimCandidate[];
  correlation: number[][];
  duels: SimDuel[];
}

export interface SimExit {
  id: string;
  n_pairs: number;
  /** Part des voix du candidat retiré qui va à chaque destination ; `rn` = candidat du RN. */
  destinations: Record<string, number>;
}

export interface SimulatorBlock {
  schema_version: string;
  run_date: string;
  algorithm: string;
  first_round: { draw_space: string; clip: [number, number]; days_left: number; k_horizon: number; min_share_for_sd: number };
  runoff: {
    sd_points: number;
    mean_shift_rn: number;
    kappa_base: number;
    kappa_scale: number;
    default_confidence: number;
    clip: [number, number];
    win_threshold: number;
    /** Lien entre les deux tours : non porté par fr_pres_sim_v1, le bloc est refusé s'il est actif. */
    link_first_round?: boolean;
    order?: string;
  };
  /** Registre des candidats : nom affichable, identifiant court, bloc, FN/RN. */
  candidates?: Record<string, { short_id: string; name: string; bloc: string; rn: boolean }>;
  exits: SimExit[];
  lineups: SimLineup[];
}

/** Hypothèse de ralliement pour un retrait sans effet mesuré (affichée comme telle). */
export interface Rally {
  to: string;
  share: number;
}

/** Tondelier : accord avec LFI annoncé le 30 nov. 2026, aucune mesure de report. */
export const DEFAULT_RALLIES: Record<string, Rally> = {
  greens_tondelier: { to: 'left_melenchon', share: 0.6 },
};

/** Règle du moteur : la correction du second tour vise le FN/RN seulement, pas Zemmour. */
export const isRn = (c: SimCandidate): boolean => c.rn ?? /^(rn|fn)_/.test(c.id);

export interface SimInput {
  /** Moyennes du premier tour par identifiant ; absent = moyenne publiée (après retraits). */
  means?: Record<string, number>;
  withdrawn?: string[];
  rallies?: Record<string, Rally>;
  /** Points ajoutés au finaliste FN/RN dans tous ses duels contre un autre camp. */
  rnShift?: number;
  /** Premier tour fixé aux moyennes : seule reste l'incertitude du second tour. */
  firstRoundFixed?: boolean;
}

export interface RedistributionRule {
  id: string;
  kind: 'exit' | 'rally' | 'bloc' | 'all';
  n_pairs?: number;
  rally?: Rally;
}

export interface CandidateResult {
  id: string;
  mean: number;
  sd: number;
  p_runoff: number;
  p_win: number;
}

export interface DuelResult {
  left: string;
  right: string;
  p_duel: number;
  left_mean: number;
  left_p10: number;
  left_p90: number;
  left_win: number;
  n_polls: number;
}

export interface SimResult {
  candidates: CandidateResult[];
  duels: DuelResult[];
  rules: RedistributionRule[];
  n: number;
}

export function checkBlock(block: SimulatorBlock): string | null {
  if (!block || block.algorithm !== SIM_ALGORITHM) return `algorithme inconnu : ${block?.algorithm}`;
  const major = Number(String(block.schema_version).split('.')[0]);
  if (major !== SIM_SCHEMA_MAJOR) return `version de schéma inconnue : ${block.schema_version}`;
  if (block.runoff.order && block.runoff.order !== SIM_RUNOFF_ORDER) return `ordre du second tour inconnu : ${block.runoff.order}`;
  if (block.runoff.link_first_round) return 'lien entre les deux tours actif : non pris en charge par fr_pres_sim_v1';
  if (block.first_round.draw_space !== 'share') return `espace de tirage inconnu : ${block.first_round.draw_space}`;
  for (const l of block.lineups) {
    const k = l.candidates.length;
    if (l.correlation.length !== k) return `${l.id} : matrice de corrélation de taille ${l.correlation.length}, attendu ${k}`;
    if (l.duels.length !== (k * (k - 1)) / 2) return `${l.id} : ${l.duels.length} duels, attendu ${(k * (k - 1)) / 2}`;
  }
  return null;
}

/** Écart-type du premier tour pour une moyenne donnée (formule du moteur : `horizon_sd`). */
export function firstRoundSd(block: SimulatorBlock, c: SimCandidate, mean: number): number {
  if (Math.abs(mean - c.mean) < 1e-9 || c.sd_now === null) return c.sd;
  const f = block.first_round;
  return Math.sqrt(c.sd_now ** 2 + f.k_horizon ** 2 * Math.max(mean, f.min_share_for_sd));
}

/** Moyennes publiées après les retraits, et la règle appliquée à chacun. */
export function redistribute(
  block: SimulatorBlock,
  lineup: SimLineup,
  withdrawn: string[] = [],
  rallies: Record<string, Rally> = DEFAULT_RALLIES,
): { means: Record<string, number>; rules: RedistributionRule[] } {
  const means: Record<string, number> = {};
  for (const c of lineup.candidates) means[c.id] = c.mean;
  const bloc: Record<string, string> = Object.fromEntries(lineup.candidates.map((c) => [c.id, c.bloc]));
  const gone = new Set<string>();
  const rules: RedistributionRule[] = [];

  const spread = (votes: number, among: string[]) => {
    const total = among.reduce((s, id) => s + means[id], 0);
    if (total <= 0 || among.length === 0) return;
    for (const id of among) means[id] += (votes * means[id]) / total;
  };

  for (const w of withdrawn) {
    if (!(w in means) || gone.has(w)) continue;
    const votes = means[w];
    gone.add(w);
    delete means[w];
    const remaining = Object.keys(means);
    if (remaining.length < 2) throw new Error('il faut au moins deux candidats');
    const exit = block.exits.find((e) => e.id === w);
    const rally = rallies[w];
    if (exit) {
      let given = 0;
      for (const [dest, share] of Object.entries(exit.destinations)) {
        const target = dest === 'rn' ? remaining.find((id) => id.startsWith('rn_')) : dest;
        if (target && target in means) {
          means[target] += votes * share;
          given += share;
        }
      }
      spread(votes * Math.max(0, 1 - given), remaining);
      rules.push({ id: w, kind: 'exit', n_pairs: exit.n_pairs });
    } else if (rally && rally.to in means) {
      means[rally.to] += votes * rally.share;
      spread(votes * (1 - rally.share), remaining);
      rules.push({ id: w, kind: 'rally', rally });
    } else {
      const sameBloc = remaining.filter((id) => bloc[id] === bloc[w]);
      spread(votes, sameBloc.length ? sameBloc : remaining);
      rules.push({ id: w, kind: sameBloc.length ? 'bloc' : 'all' });
    }
  }
  return { means, rules };
}

/** Décomposition de Cholesky (matrice symétrique définie positive, petite taille). */
function cholesky(a: number[][]): number[][] {
  const n = a.length;
  const l = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j <= i; j++) {
      let s = a[i][j];
      for (let k = 0; k < j; k++) s -= l[i][k] * l[j][k];
      if (i === j) l[i][j] = Math.sqrt(Math.max(s, 1e-12));
      else l[i][j] = s / l[j][j];
    }
  }
  return l;
}

/** Tirages fixes d'une liste : partagés par tous les réglages, pour des résultats stables. */
export interface Prepared {
  block: SimulatorBlock;
  lineup: SimLineup;
  n: number;
  seed: number;
  z: Float64Array; // n × k normales du premier tour
  eps: Float64Array; // n normales du second tour
  duelIndex: Map<string, SimDuel>;
  /** Position stable de chaque duel dans la liste : sert de flux aléatoire au second tour. */
  duelId: Map<SimDuel, number>;
}

const pairKey = (a: string, b: string) => (a < b ? `${a}|${b}` : `${b}|${a}`);

export function prepare(block: SimulatorBlock, lineupId: string, n = 20000, seed = 2027): Prepared {
  const lineup = block.lineups.find((l) => l.id === lineupId);
  if (!lineup) throw new Error(`liste inconnue : ${lineupId}`);
  const k = lineup.candidates.length;
  const rng = new Rng(seed, 1);
  const z = new Float64Array(n * k);
  for (let i = 0; i < z.length; i++) z[i] = rng.normal();
  const rngEps = new Rng(seed, 2);
  const eps = new Float64Array(n);
  for (let i = 0; i < n; i++) eps[i] = rngEps.normal();
  const duelIndex = new Map<string, SimDuel>();
  const duelId = new Map<SimDuel, number>();
  lineup.duels.forEach((d, i) => {
    duelIndex.set(pairKey(d.left, d.right), d);
    duelId.set(d, i);
  });
  return { block, lineup, n, seed, z, eps, duelIndex, duelId };
}

function quantile(sorted: Float64Array, q: number): number {
  if (sorted.length === 0) return NaN;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
}

export function simulate(prep: Prepared, input: SimInput = {}): SimResult {
  const { block, lineup, n } = prep;
  const full = lineup.candidates;
  const fullIndex = new Map(full.map((c, i) => [c.id, i]));
  const { means: base, rules } = redistribute(block, lineup, input.withdrawn ?? [], input.rallies ?? DEFAULT_RALLIES);

  const cands = full.filter((c) => c.id in base);
  const k = cands.length;
  const cols = cands.map((c) => fullIndex.get(c.id)!);
  const mu = cands.map((c) => Math.max(0, input.means?.[c.id] ?? base[c.id]));
  const total = mu.reduce((s, v) => s + v, 0);
  for (let i = 0; i < k; i++) mu[i] = (100 * mu[i]) / total;
  const sd = cands.map((c, i) => firstRoundSd(block, c, mu[i]));
  const cov = cands.map((_, i) => cands.map((__, j) => sd[i] * sd[j] * lineup.correlation[cols[i]][cols[j]]));
  const chol = cholesky(cov);
  const [lo, hi] = block.first_round.clip;
  const R = block.runoff;
  const shift = R.mean_shift_rn + (input.rnShift ?? 0);
  const rnFlag = cands.map(isRn);

  const kFull = full.length;
  const draw = new Float64Array(k);
  const runoff = new Float64Array(k);
  const win = new Float64Array(k);
  const rowDuel = new Int32Array(n);
  const rowShare = new Float64Array(n);
  const duels: SimDuel[] = [];
  const duelSlot = new Map<SimDuel, number>();
  const duelCount: number[] = [];
  const duelSum: number[] = [];
  const duelWins: number[] = [];
  const alpha = new Float64Array(4);

  for (let r = 0; r < n; r++) {
    // 1. Premier tour.
    let sum = 0;
    for (let i = 0; i < k; i++) {
      let v = mu[i];
      if (!input.firstRoundFixed) {
        const zr = r * kFull;
        for (let j = 0; j <= i; j++) v += chol[i][j] * prep.z[zr + cols[j]];
      }
      v = v < lo ? lo : v > hi ? hi : v;
      draw[i] = v;
      sum += v;
    }
    for (let i = 0; i < k; i++) draw[i] = (100 * draw[i]) / sum;

    // 2. Les deux premiers (ordre stable, comme argsort du moteur).
    let a = -1;
    let b = -1;
    for (let i = 0; i < k; i++) {
      if (a < 0 || draw[i] > draw[a]) {
        b = a;
        a = i;
      } else if (b < 0 || draw[i] > draw[b]) b = i;
    }
    runoff[a]++;
    runoff[b]++;

    // 3. Le duel, dans l'orientation du moteur.
    const duel = prep.duelIndex.get(pairKey(cands[a].id, cands[b].id))!;
    let slot = duelSlot.get(duel);
    if (slot === undefined) {
      slot = duels.length;
      duelSlot.set(duel, slot);
      duels.push(duel);
      duelCount.push(0);
      duelSum.push(0);
      duelWins.push(0);
    }
    const li = duel.left === cands[a].id ? a : b;
    const ri = li === a ? b : a;
    // Flux propre au tirage et au duel : un tirage qui reste dans le même duel
    // garde les mêmes reports quand un curseur bouge.
    const rng = new Rng(prep.seed + 7919 * (prep.duelId.get(duel)! + 1), 100 + r);
    let lt = 0;
    let rt = 0;
    for (let t = 0; t < k; t++) {
      const tr = duel.transfers[cols[t]];
      const votes = draw[t];
      if (tr === null) {
        if (t === li) lt += votes;
        else rt += votes;
        continue;
      }
      let s4 = 0;
      for (let q = 0; q < 4; q++) {
        alpha[q] = Math.max(tr[q], 1e-4);
        s4 += alpha[q];
      }
      const kappa = R.kappa_base + R.kappa_scale * tr[4];
      if (kappa <= 0) {
        lt += (votes * alpha[0]) / s4;
        rt += (votes * alpha[1]) / s4;
        continue;
      }
      const g0 = rng.gamma((kappa * alpha[0]) / s4);
      const g1 = rng.gamma((kappa * alpha[1]) / s4);
      const g2 = rng.gamma((kappa * alpha[2]) / s4);
      const g3 = rng.gamma((kappa * alpha[3]) / s4);
      const gs = g0 + g1 + g2 + g3;
      lt += (votes * g0) / gs;
      rt += (votes * g1) / gs;
    }
    let e = (100 * lt) / Math.max(lt + rt, 1e-9);
    if (duel.poll) e = duel.poll.blend * duel.poll.left_expressed + (1 - duel.poll.blend) * e;
    e += R.sd_points * prep.eps[r];
    e = e < R.clip[0] ? R.clip[0] : e > R.clip[1] ? R.clip[1] : e;
    // Correction FN/RN, après le bruit, comme le moteur ; seulement contre un autre camp.
    if (shift !== 0 && rnFlag[li] !== rnFlag[ri]) {
      e += rnFlag[li] ? shift : -shift;
      e = e < R.clip[0] ? R.clip[0] : e > R.clip[1] ? R.clip[1] : e;
    }

    // 4. Comptage, égalité partagée.
    const lw = e > R.win_threshold ? 1 : e === R.win_threshold ? 0.5 : 0;
    win[li] += lw;
    win[ri] += 1 - lw;
    rowDuel[r] = slot;
    rowShare[r] = e;
    duelCount[slot]++;
    duelSum[slot] += e;
    duelWins[slot] += lw;
  }

  const candidates: CandidateResult[] = cands
    .map((c, i) => ({ id: c.id, mean: mu[i], sd: sd[i], p_runoff: runoff[i] / n, p_win: win[i] / n }))
    .sort((x, y) => y.p_win - x.p_win || y.p_runoff - x.p_runoff || x.id.localeCompare(y.id));

  const duelResults: DuelResult[] = duels
    .map((d, s) => {
      const vals = new Float64Array(duelCount[s]);
      let m = 0;
      for (let r = 0; r < n; r++) if (rowDuel[r] === s) vals[m++] = rowShare[r];
      vals.sort();
      return {
        left: d.left,
        right: d.right,
        p_duel: duelCount[s] / n,
        left_mean: duelSum[s] / duelCount[s],
        left_p10: quantile(vals, 0.1),
        left_p90: quantile(vals, 0.9),
        left_win: duelWins[s] / duelCount[s],
        n_polls: d.poll?.n_polls ?? 0,
      };
    })
    .sort((x, y) => y.p_duel - x.p_duel);

  return { candidates, duels: duelResults, rules, n };
}

/** Rien n'a bougé : la page affiche alors les chiffres publiés. */
export function isAtRest(lineup: SimLineup, input: SimInput): boolean {
  if (input.withdrawn?.length || input.firstRoundFixed || (input.rnShift ?? 0) !== 0) return false;
  for (const c of lineup.candidates) {
    const m = input.means?.[c.id];
    if (m !== undefined && Math.abs(m - c.mean) > 0.05) return false;
  }
  return true;
}
