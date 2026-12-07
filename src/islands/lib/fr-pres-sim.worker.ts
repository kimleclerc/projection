/// <reference lib="webworker" />
/* Worker du simulateur présidentiel : le calcul (20 000 tirages) ne bloque
 * jamais la page. Les tirages fixes d'une liste sont préparés une fois et
 * réutilisés à chaque mouvement de curseur. */
import { checkBlock, prepare, simulate, type Prepared, type SimInput, type SimulatorBlock } from '../../lib/fr-pres-sim.ts';

export type WorkerRequest =
  | { type: 'load'; block: SimulatorBlock; n?: number; seed?: number }
  | { type: 'run'; id: number; lineupId: string; input: SimInput };

let block: SimulatorBlock | null = null;
let n = 20000;
let seed = 2027;
const cache = new Map<string, Prepared>();

self.onmessage = (event: MessageEvent<WorkerRequest>) => {
  const msg = event.data;
  if (msg.type === 'load') {
    const bad = checkBlock(msg.block);
    if (bad) {
      self.postMessage({ type: 'error', message: bad });
      return;
    }
    block = msg.block;
    n = msg.n ?? n;
    seed = msg.seed ?? seed;
    cache.clear();
    self.postMessage({ type: 'ready' });
    return;
  }
  if (!block) {
    self.postMessage({ type: 'error', id: msg.id, message: 'bloc non chargé' });
    return;
  }
  try {
    let prep = cache.get(msg.lineupId);
    if (!prep) {
      prep = prepare(block, msg.lineupId, n, seed);
      cache.set(msg.lineupId, prep);
    }
    const t0 = performance.now();
    const result = simulate(prep, msg.input);
    self.postMessage({ type: 'result', id: msg.id, result, ms: performance.now() - t0 });
  } catch (error) {
    self.postMessage({ type: 'error', id: msg.id, message: String(error) });
  }
};
