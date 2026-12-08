/* Données du simulateur présidentiel, au build.
 *
 * Source : web_data/france-presidential/chances_simulator.json, exporté par le
 * moteur avec le reste du contrat des chances. Tant qu'il n'existe pas, le bloc
 * d'essai du gardien (scripts/fixtures) sert de repli, pour développer la page.
 */
import type { SimulatorBlock, SimCandidate } from './fr-pres-sim.ts';
import latest from '../../web_data/france-presidential/latest.json';

const live = import.meta.glob('../../web_data/france-presidential/chances_simulator.json', { eager: true, import: 'default' });
const fixture = import.meta.glob('../../scripts/fixtures/fr-pres-simulator-2026-12-07.json', { eager: true, import: 'default' });

export const simBlock = (Object.values(live)[0] ?? Object.values(fixture)[0]) as SimulatorBlock;
export const simBlockIsFixture = Object.values(live).length === 0;

/** Noms complets : registre du bloc, sinon listes publiées. */
export const candidateNames: Record<string, string> = (() => {
  const names: Record<string, string> = {};
  for (const [id, c] of Object.entries(simBlock.candidates ?? {})) names[id] = c.name;
  for (const s of (latest as any).scenarios ?? []) {
    for (const q of s.qualification ?? []) names[q.candidate_id] ??= q.candidate_name;
  }
  return names;
})();

/** Ce qu'il faut pour afficher la page au repos sans JavaScript : pas de matrices. */
export interface LineupSummary {
  id: string;
  label: string;
  candidates: Pick<SimCandidate, 'id' | 'short_id' | 'bloc' | 'mean' | 'sd' | 'published'>[];
}

export const lineupSummaries: LineupSummary[] = simBlock.lineups.map((l) => ({
  id: l.id,
  label: l.label,
  candidates: l.candidates.map(({ id, short_id, bloc, mean, sd, published }) => ({ id, short_id, bloc, mean, sd, published })),
}));
