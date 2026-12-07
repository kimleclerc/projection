/* Client du worker : une seule requête en vol, la dernière demandée gagne.
 * Pendant qu'un calcul tourne, les mouvements de curseur suivants écrasent la
 * requête en attente ; la page n'affiche jamais un résultat périmé. */
import type { SimInput, SimResult, SimulatorBlock } from '../../lib/fr-pres-sim.ts';

type Listener = (result: SimResult, ms: number) => void;

export class FrPresSimClient {
  private worker: Worker;
  private nextId = 1;
  private inFlight: number | null = null;
  private pending: { lineupId: string; input: SimInput } | null = null;
  private onResult: Listener;
  private onError: (message: string) => void;

  constructor(block: SimulatorBlock, onResult: Listener, onError: (message: string) => void) {
    this.onResult = onResult;
    this.onError = onError;
    this.worker = new Worker(new URL('./fr-pres-sim.worker.ts', import.meta.url), { type: 'module' });
    this.worker.onmessage = (event) => {
      const msg = event.data;
      if (msg.type === 'error') {
        this.inFlight = null;
        this.onError(msg.message);
        return;
      }
      if (msg.type !== 'result') return;
      const latest = this.pending === null;
      this.inFlight = null;
      if (latest) this.onResult(msg.result, msg.ms);
      this.flush();
    };
    this.worker.postMessage({ type: 'load', block });
  }

  run(lineupId: string, input: SimInput): void {
    this.pending = { lineupId, input };
    this.flush();
  }

  private flush(): void {
    if (this.inFlight !== null || this.pending === null) return;
    const { lineupId, input } = this.pending;
    this.pending = null;
    this.inFlight = this.nextId++;
    this.worker.postMessage({ type: 'run', id: this.inFlight, lineupId, input });
  }

  destroy(): void {
    this.worker.terminate();
  }
}
