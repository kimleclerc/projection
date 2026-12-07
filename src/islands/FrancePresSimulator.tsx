/* Simulateur de la présidentielle 2027.
 *
 * Le lecteur choisit une liste de candidats publiée et règle le premier tour.
 * Le calcul rejoue la simulation du moteur dans un worker (src/lib/fr-pres-sim.ts).
 * Au repos, le tableau montre les chiffres publiés, pas ceux du worker.
 *
 * Le rendu serveur n'a besoin que des listes résumées (props) : la page répond
 * sans JavaScript. Le bloc complet (corrélations, duels, reports) est lu dans
 * le <script type="application/json"> posé par la page, au montage.
 */
import { useEffect, useMemo, useRef, useState } from 'preact/hooks';
import { blocHex } from '../lib/fr-pres';
import type { SimInput, SimResult, SimulatorBlock } from '../lib/fr-pres-sim.ts';
import type { LineupSummary } from '../lib/fr-pres-sim-data.ts';
import { readUrlParam, setUrlParam } from './lib/urlState';
import CopyLink from './lib/CopyLink';
import { FrPresSimClient } from './lib/frPresSimClient';

type Locale = 'fr' | 'en' | 'es';

interface Props {
  locale: Locale;
  lineups: LineupSummary[];
  names: Record<string, string>;
  runDate: string;
  dataId: string;
}

const COPY = {
  fr: {
    lineup: 'Liste de candidats',
    lineupHelp: 'Les listes testées par les instituts. La première est la plus sondée.',
    firstRound: 'Premier tour',
    firstRoundHelp: 'Faites bouger un candidat : les autres s’ajustent pour que le total reste à 100 %. Le trait marque notre moyenne.',
    fixed: 'Prendre ces chiffres comme le résultat du premier tour',
    fixedHelp: 'Sans cette case, chaque simulation garde l’incertitude qui reste d’ici au vote, autour de vos chiffres.',
    reset: 'Revenir à notre projection',
    candidate: 'Candidat',
    runoff: 'Second tour',
    win: 'Élection',
    ours: 'Notre projection',
    atRest: (who: string, n: string) => `Point de départ : notre projection. ${who} gagne dans ${n} cas sur 100.`,
    moved: (who: string, n: string, m: string) => `Dans votre scénario, ${who} gagne dans ${n} cas sur 100 (${m} dans notre projection).`,
    tableMeta: (d: string, n: string) => `Chances sur 100 · ${n} simulations faites sur votre appareil · projection du ${d}`,
    tableMetaRest: (d: string) => `Chances sur 100 · projection publiée le ${d}`,
    others: 'Les autres candidats atteignent le second tour dans moins d’un cas sur 100.',
    duels: 'Les seconds tours les plus probables',
    duel: 'Duel',
    happens: 'Se produit',
    score: 'Score du favori',
    favWins: 'Le favori gagne',
    vs: 'contre',
    range: (a: string, b: string) => `de ${a} à ${b}`,
    duelsNote: 'Score : part des suffrages exprimés au second tour, en moyenne, avec la fourchette qui contient 8 simulations sur 10. Les sondages de second tour pèsent jusqu’aux quatre cinquièmes de ce score, le premier tour pour le reste : bouger le premier tour change surtout qui se qualifie.',
    computing: 'Calcul en cours',
    error: 'Le calcul n’a pas pu se faire sur cet appareil. Les chiffres affichés sont ceux de notre projection.',
    sliderLabel: (name: string) => `${name}, premier tour`,
    cases: (n: string) => `${n} sur 100`,
  },
  en: {
    lineup: 'Candidate lineup',
    lineupHelp: 'The lineups pollsters have tested. The first one is the most polled.',
    firstRound: 'First round',
    firstRoundHelp: 'Move a candidate and the others adjust so the total stays at 100%. The tick marks our average.',
    fixed: 'Treat these numbers as the first-round result',
    fixedHelp: 'Unchecked, each simulation keeps the uncertainty left before the vote, around your numbers.',
    reset: 'Back to our forecast',
    candidate: 'Candidate',
    runoff: 'Runoff',
    win: 'Wins',
    ours: 'Our forecast',
    atRest: (who: string, n: string) => `Starting point: our forecast. ${who} wins in ${n} cases out of 100.`,
    moved: (who: string, n: string, m: string) => `In your scenario, ${who} wins in ${n} cases out of 100 (${m} in our forecast).`,
    tableMeta: (d: string, n: string) => `Chances out of 100 · ${n} simulations run on your device · forecast of ${d}`,
    tableMetaRest: (d: string) => `Chances out of 100 · forecast published ${d}`,
    others: 'The other candidates reach the runoff in fewer than 1 case out of 100.',
    duels: 'The most likely runoffs',
    duel: 'Runoff',
    happens: 'Happens',
    score: 'Favourite’s share',
    favWins: 'Favourite wins',
    vs: 'vs.',
    range: (a: string, b: string) => `${a} to ${b}`,
    duelsNote: 'Share: average share of the valid runoff vote, with the range that holds 8 simulations out of 10. Runoff polls account for up to four fifths of that share and the first round for the rest, so moving the first round mostly changes who qualifies.',
    computing: 'Calculating',
    error: 'The calculation could not run on this device. The numbers shown are our forecast.',
    sliderLabel: (name: string) => `${name}, first round`,
    cases: (n: string) => `${n} in 100`,
  },
  es: {
    lineup: 'Lista de candidatos',
    lineupHelp: 'Las listas que han probado los institutos. La primera es la más encuestada.',
    firstRound: 'Primera vuelta',
    firstRoundHelp: 'Mueva un candidato y los demás se ajustan para que el total siga en 100 %. La marca indica nuestro promedio.',
    fixed: 'Tomar estas cifras como el resultado de la primera vuelta',
    fixedHelp: 'Sin esta casilla, cada simulación conserva la incertidumbre que queda hasta la votación, alrededor de sus cifras.',
    reset: 'Volver a nuestra proyección',
    candidate: 'Candidato',
    runoff: 'Segunda vuelta',
    win: 'Gana',
    ours: 'Nuestra proyección',
    atRest: (who: string, n: string) => `Punto de partida: nuestra proyección. ${who} gana en ${n} casos de cada 100.`,
    moved: (who: string, n: string, m: string) => `En su escenario, ${who} gana en ${n} casos de cada 100 (${m} en nuestra proyección).`,
    tableMeta: (d: string, n: string) => `Probabilidades sobre 100 · ${n} simulaciones hechas en su dispositivo · proyección del ${d}`,
    tableMetaRest: (d: string) => `Probabilidades sobre 100 · proyección publicada el ${d}`,
    others: 'Los demás candidatos llegan a la segunda vuelta en menos de 1 caso de cada 100.',
    duels: 'Las segundas vueltas más probables',
    duel: 'Duelo',
    happens: 'Ocurre',
    score: 'Voto del favorito',
    favWins: 'Gana el favorito',
    vs: 'contra',
    range: (a: string, b: string) => `de ${a} a ${b}`,
    duelsNote: 'Voto: porcentaje medio de los votos válidos en la segunda vuelta, con la horquilla que contiene 8 simulaciones de cada 10. Las encuestas de segunda vuelta pesan hasta cuatro quintos de ese porcentaje y la primera vuelta el resto: mover la primera vuelta cambia sobre todo quién se clasifica.',
    computing: 'Calculando',
    error: 'El cálculo no pudo hacerse en este dispositivo. Las cifras que se muestran son las de nuestra proyección.',
    sliderLabel: (name: string) => `${name}, primera vuelta`,
    cases: (n: string) => `${n} de 100`,
  },
} as const;

const intlLocale = (l: Locale) => (l === 'fr' ? 'fr-FR' : l === 'es' ? 'es-ES' : 'en-CA');

/** `?v=lepen:33.5,melenchon:17` : parts du premier tour, une décimale. */
function encodeMeans(lineup: LineupSummary, means: Record<string, number>): string {
  return lineup.candidates.map((c) => `${c.short_id}:${(Math.round(means[c.id] * 10) / 10).toString()}`).join(',');
}
function decodeMeans(lineup: LineupSummary, raw: string | null): Record<string, number> | null {
  if (!raw) return null;
  const byShort = new Map(lineup.candidates.map((c) => [c.short_id, c.id]));
  const out: Record<string, number> = Object.fromEntries(lineup.candidates.map((c) => [c.id, c.mean]));
  let found = false;
  for (const part of raw.split(',')) {
    const [k, v] = part.split(':');
    const id = byShort.get(k);
    const x = Number(v);
    if (id && Number.isFinite(x) && x >= 0 && x <= 100) {
      out[id] = x;
      found = true;
    }
  }
  if (!found) return null;
  const total = Object.values(out).reduce((s, v) => s + v, 0);
  if (total <= 0) return null;
  for (const id of Object.keys(out)) out[id] = (100 * out[id]) / total;
  return out;
}

export default function FrancePresSimulator({ locale, lineups, names, runDate, dataId }: Props) {
  const t = COPY[locale] ?? COPY.fr;
  const nf1 = useMemo(() => new Intl.NumberFormat(intlLocale(locale), { minimumFractionDigits: 1, maximumFractionDigits: 1 }), [locale]);
  const nfInt = useMemo(() => new Intl.NumberFormat(intlLocale(locale)), [locale]);
  const pct = (v: number) => (locale === 'en' ? `${nf1.format(v)}%` : `${nf1.format(v)} %`);
  const pct0 = (v: number) => (locale === 'en' ? `${Math.round(v)}%` : `${Math.round(v)} %`);
  const n100 = (p: number) => {
    const v = p * 100;
    if (v > 0 && v < 0.5) return locale === 'fr' ? '< 1' : '<1';
    if (v > 99.5 && v < 100) return locale === 'fr' ? '> 99' : '>99';
    return String(Math.round(v));
  };
  const day = (iso: string) =>
    new Date(`${iso}T12:00:00Z`).toLocaleDateString(intlLocale(locale), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  const name = (id: string) => names[id] ?? id;

  const [lineupId, setLineupId] = useState(lineups[0].id);
  const lineup = lineups.find((l) => l.id === lineupId) ?? lineups[0];
  const [means, setMeans] = useState<Record<string, number> | null>(null);
  const [fixed, setFixed] = useState(false);
  const [result, setResult] = useState<SimResult | null>(null);
  const [computing, setComputing] = useState(false);
  const [error, setError] = useState(false);
  const client = useRef<FrPresSimClient | null>(null);
  const ready = useRef(false);
  const [loaded, setLoaded] = useState(false);

  const atRest = means === null && !fixed;
  const current = (id: string) => means?.[id] ?? lineup.candidates.find((c) => c.id === id)!.mean;

  // Montage : lire l'URL, puis démarrer le worker avec le bloc complet.
  useEffect(() => {
    const sc = readUrlParam('sc');
    const start = lineups.find((l) => l.id === sc) ?? lineups[0];
    setLineupId(start.id);
    setMeans(decodeMeans(start, readUrlParam('v')));
    setFixed(readUrlParam('fix') === '1');
    try {
      const block = JSON.parse(document.getElementById(dataId)!.textContent!) as SimulatorBlock;
      client.current = new FrPresSimClient(
        block,
        (res) => {
          setResult(res);
          setComputing(false);
        },
        () => {
          setError(true);
          setComputing(false);
        },
      );
      ready.current = true;
    } catch {
      setError(true);
    }
    setLoaded(true);
    return () => client.current?.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Chaque réglage relance le calcul et réécrit l'URL.
  useEffect(() => {
    if (!ready.current || !client.current) return;
    const input: SimInput = { means: means ?? undefined, firstRoundFixed: fixed };
    setComputing(true);
    client.current.run(lineup.id, input);
    setUrlParam('sc', lineup.id === lineups[0].id ? null : lineup.id);
    setUrlParam('v', means ? encodeMeans(lineup, means) : null);
    setUrlParam('fix', fixed ? '1' : null);
  }, [loaded, lineup.id, means, fixed]);

  const move = (id: string, raw: number) => {
    const v = Math.min(100, Math.max(0, raw));
    const base = Object.fromEntries(lineup.candidates.map((c) => [c.id, current(c.id)]));
    const othersTotal = lineup.candidates.reduce((s, c) => (c.id === id ? s : s + base[c.id]), 0);
    const next: Record<string, number> = {};
    for (const c of lineup.candidates) {
      if (c.id === id) next[c.id] = v;
      else next[c.id] = othersTotal > 0 ? (base[c.id] * (100 - v)) / othersTotal : (100 - v) / (lineup.candidates.length - 1);
    }
    setMeans(next);
  };

  const chooseLineup = (id: string) => {
    setLineupId(id);
    setMeans(null);
    setResult(null);
  };

  const reset = () => {
    setMeans(null);
    setFixed(false);
  };

  // Ce que montre le tableau : chiffres publiés au repos (ou tant que le calcul
  // n'a pas abouti), sinon ceux du worker.
  const useComputed = !atRest && result !== null && !error;
  const rows = lineup.candidates
    .map((c) => {
      const r = useComputed ? result!.candidates.find((x) => x.id === c.id) : undefined;
      return {
        id: c.id,
        bloc: c.bloc,
        p_runoff: r ? r.p_runoff : c.published.p_runoff,
        p_win: r ? r.p_win : c.published.p_win,
        published: c.published.p_win,
      };
    })
    .sort((a, b) => b.p_win - a.p_win || b.p_runoff - a.p_runoff);
  const shownRows = rows.filter((r) => r.p_runoff >= 0.005 || r.p_win >= 0.005 || r.published >= 0.005);
  const lead = rows[0];
  const answer = useComputed ? t.moved(name(lead.id), n100(lead.p_win), n100(lead.published)) : t.atRest(name(lead.id), n100(lead.p_win));

  const duels = (result?.duels ?? [])
    .filter((d) => d.p_duel >= 0.01)
    .slice(0, 6)
    .map((d) => {
      const leftFav = d.left_win >= 0.5;
      return {
        key: `${d.left}|${d.right}`,
        fav: leftFav ? d.left : d.right,
        other: leftFav ? d.right : d.left,
        p: d.p_duel,
        share: leftFav ? d.left_mean : 100 - d.left_mean,
        lo: leftFav ? d.left_p10 : 100 - d.left_p90,
        hi: leftFav ? d.left_p90 : 100 - d.left_p10,
        wins: leftFav ? d.left_win : 1 - d.left_win,
      };
    });

  const sliderMax = (c: LineupSummary['candidates'][number]) => Math.min(70, Math.ceil(c.mean + 3 * c.sd));

  return (
    <div class="fps">
      <p class="fps-answer" aria-live="polite">{answer}</p>

      <div class="fps-results" aria-busy={computing ? 'true' : 'false'}>
        <table>
          <thead>
            <tr>
              <th scope="col">{t.candidate}</th>
              <th scope="col" class="num">{t.runoff}</th>
              <th scope="col" class="num">{t.win}</th>
              {useComputed && <th scope="col" class="num ours">{t.ours}</th>}
            </tr>
          </thead>
          <tbody>
            {shownRows.map((r) => (
              <tr key={r.id}>
                <th scope="row"><span class="sw" style={{ background: blocHex(r.bloc) }} aria-hidden="true" />{name(r.id)}</th>
                <td class="num big">{n100(r.p_runoff)}</td>
                <td class="num big" style={{ color: blocHex(r.bloc) }}>{n100(r.p_win)}</td>
                {useComputed && <td class="num ours">{n100(r.published)}</td>}
              </tr>
            ))}
          </tbody>
        </table>
        {shownRows.length < rows.length && <p class="foot">{t.others}</p>}
        <p class="foot">
          {useComputed ? t.tableMeta(day(runDate), nfInt.format(result!.n)) : t.tableMetaRest(day(runDate))}
          {computing && !atRest ? ` · ${t.computing}` : ''}
        </p>
        {error && <p class="foot">{t.error}</p>}
      </div>

      <section class="fps-controls" aria-labelledby="fps-first-round">
        <div class="fps-field">
          <label class="fps-label" for="fps-lineup">{t.lineup}</label>
          <select id="fps-lineup" value={lineup.id} onChange={(e) => chooseLineup((e.target as HTMLSelectElement).value)}>
            {lineups.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
          </select>
          <p class="fps-help">{t.lineupHelp}</p>
        </div>

        <h2 id="fps-first-round" class="fps-h2">{t.firstRound}</h2>
        <p class="fps-help">{t.firstRoundHelp}</p>
        <ul class="fps-sliders">
          {[...lineup.candidates].sort((a, b) => b.mean - a.mean).map((c) => {
            const max = sliderMax(c);
            const v = current(c.id);
            return (
              <li key={c.id} class="fps-slider">
                <label for={`fps-${c.short_id}`}>
                  <span class="sw" style={{ background: blocHex(c.bloc) }} aria-hidden="true" />
                  {name(c.id)}
                </label>
                <output for={`fps-${c.short_id}`}>{pct(v)}</output>
                <span class="fps-track">
                  <input
                    id={`fps-${c.short_id}`}
                    type="range"
                    min={0}
                    max={max}
                    step={0.1}
                    value={Math.min(v, max)}
                    aria-valuetext={pct(v)}
                    aria-label={t.sliderLabel(name(c.id))}
                    onInput={(e) => move(c.id, Number((e.target as HTMLInputElement).value))}
                  />
                  <i class="fps-tick" style={{ left: `${(c.mean / max) * 100}%` }} aria-hidden="true" />
                </span>
              </li>
            );
          })}
        </ul>
        <label class="fps-check">
          <input type="checkbox" checked={fixed} onChange={(e) => setFixed((e.target as HTMLInputElement).checked)} />
          <span>{t.fixed}</span>
        </label>
        <p class="fps-help">{t.fixedHelp}</p>
        <p class="fps-actions">
          <button type="button" class="vs-btn-secondary" onClick={reset} disabled={atRest}>{t.reset}</button>
          <CopyLink locale={locale} />
        </p>
      </section>

      {duels.length > 0 && (
        <section class="fps-duels" aria-labelledby="fps-duels-title">
          <h2 id="fps-duels-title" class="fps-h2">{t.duels}</h2>
          <table>
            <thead>
              <tr>
                <th scope="col">{t.duel}</th>
                <th scope="col" class="num">{t.happens}</th>
                <th scope="col" class="num">{t.score}</th>
                <th scope="col" class="num">{t.favWins}</th>
              </tr>
            </thead>
            <tbody>
              {duels.map((d) => (
                <tr key={d.key}>
                  <th scope="row">{name(d.fav)} {t.vs} {name(d.other)}</th>
                  <td class="num">{t.cases(n100(d.p))}</td>
                  <td class="num">{pct0(d.share)} <small>({t.range(pct0(d.lo), pct0(d.hi))})</small></td>
                  <td class="num">{t.cases(n100(d.wins))}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p class="foot">{t.duelsNote}</p>
        </section>
      )}
    </div>
  );
}
