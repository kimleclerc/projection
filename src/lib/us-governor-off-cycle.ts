/**
 * États qui ont élu leur gouverneur en 2026 mais n'en élisent pas en 2028.
 *
 * Le desk sert us_governor_2028 depuis le 1er déc. 2026 : les fiches suivent les
 * 11 courses de 2028, et 34 États de la carte de 2026 (Californie, Floride…)
 * n'en ont plus. Leurs adresses restent servies par une page courte qui dit
 * qui a gagné en 2026 et quand l'État revote, plutôt qu'une page introuvable.
 * Même patron que us-senate-off-cycle.ts.
 */
import eve from '../data/us-governor-2026-eve/latest.json';
import current from '../../web_data/us-governor/latest.json';
import snapshot from '../data/us-results-snapshot.json';
import { ridingSlug } from './riding-adapters/types';

export interface OffCycleGovernorState {
  id: string;
  slug: string;
  province: string;
  name: { en: string; fr: string };
  winner2026?: { name: string; party: string };
}

type Race = { riding_id: string; name_en: string; name_fr?: string; province: string };
const up2028 = new Set((current as { ridings: Race[] }).ridings.map((r) => r.riding_id));
const calls = (snapshot as unknown as { calls: { riding_id: string; party_code: string; candidate_name?: string }[] }).calls;

export function offCycleGovernorStates(): OffCycleGovernorState[] {
  return (eve as unknown as { ridings: Race[] }).ridings
    .filter((r) => !up2028.has(r.riding_id))
    .map((r) => {
      const call = calls.find((c) => c.riding_id === `G-${String(r.riding_id).padStart(5, '0')}`);
      return {
        id: r.riding_id,
        slug: ridingSlug(r.riding_id, r.name_en || r.name_fr || ''),
        province: r.province,
        name: { en: r.name_en, fr: r.name_fr || r.name_en },
        winner2026: call?.candidate_name
          ? { name: call.candidate_name.replace(/\s*\((?:I|DEM|Dem|REP)\)/g, '').trim(), party: call.party_code }
          : undefined,
      };
    });
}
