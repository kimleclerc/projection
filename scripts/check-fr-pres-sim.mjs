#!/usr/bin/env node
/* Gardien du simulateur de la présidentielle, côté site.
 *
 * Importe le vrai module servi au navigateur (src/lib/fr-pres-sim.ts) et
 * vérifie :
 * 1. qu'il reproduit, au repos, les chances publiées de chaque liste (même
 *    run, même bloc) à 0,8 point près ;
 * 2. que les curseurs agissent dans le bon sens ;
 * 3. que les retraits conservent 100 % des voix et suivent la règle annoncée ;
 * 4. que le calcul est déterministe et ne saute pas pour un petit mouvement.
 *
 * Source : FR_PRES_SIM_BLOCK si défini, sinon
 * web_data/france-presidential/chances_simulator.json, sinon la copie du
 * fichier livré par le moteur (models 3de779bd6, run du 7 déc. 2026) dans
 * scripts/fixtures.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkBlock, prepare, simulate, redistribute, isAtRest } from '../src/lib/fr-pres-sim.ts';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIVE = path.join(ROOT, 'web_data/france-presidential/chances_simulator.json');
const FIXTURE = path.join(ROOT, 'scripts/fixtures/fr-pres-simulator-2026-12-07.json');
// FR_PRES_SIM_BLOCK : vérifier un autre bloc (export d'essai du moteur) sans le copier.
const source = process.env.FR_PRES_SIM_BLOCK || (fs.existsSync(LIVE) ? LIVE : FIXTURE);
const block = JSON.parse(fs.readFileSync(source, 'utf8'));
const TOL = 0.008; // 0,8 point : plus de 4 écarts-types du bruit Monte-Carlo des deux calculs
const N = 100000;

const errors = [];
const notes = [];
const pts = (x) => (100 * x).toFixed(2);

const bad = checkBlock(block);
if (bad) {
  console.error(`check:fr-pres-sim : bloc refusé (${path.relative(ROOT, source)}) : ${bad}`);
  process.exit(1);
}

// 1. Parité au repos, sur chaque liste publiée.
let worst = 0;
const t0 = performance.now();
for (const lineup of block.lineups) {
  const res = simulate(prepare(block, lineup.id, N));
  for (const c of lineup.candidates) {
    const r = res.candidates.find((x) => x.id === c.id);
    for (const key of ['p_runoff', 'p_win']) {
      const d = Math.abs(r[key] - c.published[key]);
      worst = Math.max(worst, d);
      if (d > TOL) errors.push(`${lineup.label} · ${c.id} · ${key} : ${pts(r[key])} contre ${pts(c.published[key])} publié`);
    }
  }
}
const perRun = (performance.now() - t0) / block.lineups.length;
notes.push(`parité : écart maximal ${pts(worst)} pt sur ${block.lineups.length} listes (${N} tirages, ${perRun.toFixed(0)} ms par liste)`);

// Les contrôles suivants portent sur la liste par défaut, à 20 000 tirages (taille du navigateur).
const lineup = block.lineups[0];
const prep = prepare(block, lineup.id);
const byId = (res) => Object.fromEntries(res.candidates.map((c) => [c.id, c]));
const base = byId(simulate(prep));
const ids = lineup.candidates.map((c) => c.id);
const lepen = ids.find((id) => id.startsWith('rn_'));
const second = lineup.candidates[1].id;

// 2. Sens des curseurs.
{
  const up = byId(simulate(prep, { means: { [second]: lineup.candidates[1].mean + 5 } }));
  if (!(up[second].p_runoff > base[second].p_runoff)) errors.push(`${second} +5 : la chance d'aller au second tour ne monte pas`);
  const shifted = byId(simulate(prep, { rnShift: -5 }));
  if (!(shifted[lepen].p_win < base[lepen].p_win - 0.03)) errors.push(`glissement −5 : ${lepen} ne baisse pas (${pts(base[lepen].p_win)} → ${pts(shifted[lepen].p_win)})`);
  const fixed = byId(simulate(prep, { firstRoundFixed: true }));
  const top2 = [...lineup.candidates].sort((a, b) => b.mean - a.mean).slice(0, 2).map((c) => c.id);
  for (const id of top2) if (fixed[id].p_runoff !== 1) errors.push(`premier tour fixé : ${id} devrait aller au second tour à coup sûr`);
  notes.push(`${second} +5 : second tour ${pts(base[second].p_runoff)} → ${pts(up[second].p_runoff)} ; glissement −5 : ${lepen} élu ${pts(base[lepen].p_win)} → ${pts(shifted[lepen].p_win)}`);
}

// 3. Retraits : 100 % des voix conservées, règle annoncée.
for (const l of block.lineups) {
  for (const c of l.candidates) {
    const { means, rules } = redistribute(block, l, [c.id]);
    const total = Object.values(means).reduce((s, v) => s + v, 0);
    const before = l.candidates.reduce((s, x) => s + x.mean, 0);
    if (Math.abs(total - before) > 1e-6) errors.push(`${l.label} sans ${c.id} : ${total.toFixed(3)} au lieu de ${before.toFixed(3)}`);
    const exit = block.exits.find((e) => e.id === c.id);
    if (exit && rules[0].kind !== 'exit') errors.push(`${c.id} : effet mesuré disponible mais règle ${rules[0].kind}`);
  }
}
{
  const withTondelier = block.lineups.find((l) => l.candidates.some((c) => c.id === 'greens_tondelier'));
  if (withTondelier) {
    const before = Object.fromEntries(withTondelier.candidates.map((c) => [c.id, c.mean]));
    const { means, rules } = redistribute(block, withTondelier, ['greens_tondelier']);
    const gain = means.left_melenchon - before.left_melenchon;
    if (rules[0].kind !== 'rally' || gain < 0.6 * before.greens_tondelier - 1e-9) errors.push('Tondelier : le ralliement à Mélenchon (60 %) n’est pas appliqué');
  }
  const withAttal = block.lineups.find((l) => ['centre_philippe', 'centre_attal'].every((id) => l.candidates.some((c) => c.id === id)));
  if (withAttal) {
    const before = Object.fromEntries(withAttal.candidates.map((c) => [c.id, c.mean]));
    const { means } = redistribute(block, withAttal, ['centre_philippe']);
    notes.push(`sans Philippe (${withAttal.label}) : Attal ${before.centre_attal.toFixed(1)} → ${means.centre_attal.toFixed(1)}`);
  }
  const res = simulate(prep, { withdrawn: [second] });
  if (res.candidates.some((c) => c.id === second)) errors.push('un candidat retiré figure encore dans les résultats');
  const sum = res.candidates.reduce((s, c) => s + c.p_runoff, 0);
  if (Math.abs(sum - 2) > 1e-9) errors.push(`les chances d'aller au second tour font ${sum.toFixed(4)}, pas 2`);
}

// 4. Déterminisme et stabilité.
{
  const again = byId(simulate(prepare(block, lineup.id)));
  if (ids.some((id) => again[id].p_win !== base[id].p_win)) errors.push('deux calculs identiques ne donnent pas le même résultat');
  const nudged = byId(simulate(prep, { means: { [second]: lineup.candidates[1].mean + 0.1 } }));
  const jump = Math.max(...ids.map((id) => Math.abs(nudged[id].p_win - base[id].p_win)));
  if (jump > 0.005) errors.push(`un mouvement de 0,1 point fait sauter une chance de ${pts(jump)} points`);
  if (!isAtRest(lineup, {}) || isAtRest(lineup, { rnShift: 1 })) errors.push('isAtRest : mauvais diagnostic');
}

for (const n of notes) console.log(`check:fr-pres-sim : ${n}`);
if (errors.length) {
  for (const e of errors) console.error(`check:fr-pres-sim : ${e}`);
  process.exit(1);
}
console.log(`check:fr-pres-sim : OK (${path.relative(ROOT, source)})`);
