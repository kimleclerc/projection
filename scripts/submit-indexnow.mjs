#!/usr/bin/env node
/**
 * Submit URLs to IndexNow (Bing, Yandex, Seznam, …) after a deploy.
 *
 * IndexNow lets us ping search engines the moment content changes instead
 * of waiting for the next crawl. Bing in particular leans on it heavily.
 *
 * How it works:
 *   1. A verification key file is hosted at the site root
 *      (e218854fe8e84c5d01aba2961670c496.txt). Search engines fetch it to
 *      confirm we own the key before trusting our submissions.
 *   2. We POST a JSON body { host, key, keyLocation, urlList } to one
 *      IndexNow endpoint; participating engines share submissions.
 *
 * Usage:
 *   node scripts/submit-indexnow.mjs               # submit a curated set of
 *                                                  # high-value hub/index URLs
 *   node scripts/submit-indexnow.mjs --all         # submit every sitemap URL
 *                                                  # (batched by 10 000)
 *   node scripts/submit-indexnow.mjs --url <u> …   # submit specific URLs
 *
 * Run AFTER `npm run build` (it reads dist/sitemap-0.xml for --all). Safe to
 * re-run; IndexNow is idempotent.
 *
 * Note: this is a manual/CI step, not part of the static build — Cloudflare
 * Pages can't POST on deploy. Run it locally or from a deploy hook once the
 * new content is live.
 */
import { readFileSync, existsSync, appendFileSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(__dirname, '..');

const HOST = 'vote-scope.com';
const KEY = 'e218854fe8e84c5d01aba2961670c496';
const KEY_LOCATION = `https://${HOST}/${KEY}.txt`;
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const BATCH_SIZE = 10000; // IndexNow hard cap per request

// Curated default set — the pages that change most and matter most for
// fresh-crawl. Used when no --all / --url flag is given.
const CURATED = [
  '/en/', '/fr/', '/es/',
  '/en/canada/', '/fr/canada/', '/es/canada/',
  '/en/canada/federal/', '/fr/canada/federal/', '/es/canada/federal/',
  '/en/canada/quebec/', '/fr/canada/quebec/', '/es/canada/quebec/',
  // Soirée du 5 octobre 2026 : la page de résultats doit être connue des
  // moteurs AVANT le scrutin — une URL créée le soir même ne se classe pas
  // le soir même.
  '/fr/canada/quebec/resultats/', '/en/canada/quebec/results/', '/es/canada/quebec/resultados/',
  '/en/canada/ontario/', '/fr/canada/ontario/', '/es/canada/ontario/',
  // Espagne — desk ouvert le 2026-10-03 (élection anticipée probable) : hub et
  // sondages bougent à chaque mise à jour.
  '/en/spain/', '/fr/spain/', '/es/spain/',
  '/en/spain/polls/', '/fr/spain/sondages/', '/es/spain/sondeos/',
  // Colombie-Britannique — desk ouvert le 2026-09-18, dans un contexte de
  // scrutin anticipé possible : la projection et le hub de sondages bougent à
  // chaque run, et l'index des 93 circonscriptions est la porte d'entrée des
  // recherches par circonscription.
  '/en/canada/british-columbia/', '/fr/canada/colombie-britannique/', '/es/canada/columbia-britanica/',
  '/en/canada/british-columbia/ridings/', '/fr/canada/colombie-britannique/circonscriptions/', '/es/canada/columbia-britanica/distritos/',
  '/en/canada/british-columbia/polls/', '/fr/canada/colombie-britannique/sondages/', '/es/canada/columbia-britanica/sondeos/',
  '/en/canada/british-columbia/uncertainty/', '/fr/canada/colombie-britannique/incertitude/', '/es/canada/columbia-britanica/incertidumbre/',
  '/en/us/', '/fr/us/', '/es/us/',
  '/en/us/house/', '/fr/us/chambre/', '/es/us/house/',
  '/en/us/senate/', '/fr/us/senat/', '/es/us/senate/',
  // Gouverneurs — section ouverte le 2026-09-04. Les trois pages de
  // projection et les deux index bougent à chaque run nocturne.
  '/en/us/governors/', '/fr/us/gouverneurs/', '/es/us/gobernadores/',
  '/en/us/governors/races/', '/fr/us/gouverneurs/courses/', '/es/us/gobernadores/carreras/',
  '/en/us/governors/polls/', '/fr/us/gouverneurs/sondages/', '/es/us/gobernadores/sondeos/',
  // Vote anticipé — page ouverte le 2026-10-26, mise à jour chaque jour
  // jusqu'au scrutin du 3 novembre.
  '/en/us/early-vote/', '/fr/us/vote-anticipe/', '/es/us/voto-anticipado/',
  '/en/us/indexes/lame-duck/', '/fr/us/indexes/lame-duck/', '/es/us/indexes/lame-duck/',
  // Desk des marchés et comparateur de modèles, ouverts le 2026-09-19. Le
  // premier suit deux bourses en direct, le second porte les toplines de sept
  // prévisionnistes : ces douze pages changent tous les jours, et « kalshi »
  // vaut à lui seul 222 500 impressions de recherche sur trois mois.
  '/en/us/prediction-markets/', '/fr/us/marches-previsionnels/', '/es/us/mercados-de-prediccion/',
  '/en/us/house/compare-forecasts/', '/fr/us/chambre/comparer-les-previsions/', '/es/us/house/comparar-pronosticos/',
  '/en/us/senate/compare-forecasts/', '/fr/us/senat/comparer-les-previsions/', '/es/us/senate/comparar-pronosticos/',
  '/en/us/governors/compare-forecasts/', '/fr/us/gouverneurs/comparer-les-previsions/', '/es/us/gobernadores/comparar-pronosticos/',
  // Pages de sondage France, une par enquête réelle — la plus grosse demande
  // française du site (« sondage présidentielle 2027 », 39 600 impressions).
  '/en/france/polls/', '/fr/france/sondages/', '/es/france/sondeos/',
  // Les indices « maison » bougent tous les jours et n'étaient jamais soumis,
  // à l'exception du canard boiteux : le hub, la Bernache et surtout le pupitre
  // de la guerre commerciale, qui se met à jour avec les marchés live.
  '/en/indexes/', '/fr/indexes/', '/es/indexes/',
  '/en/indexes/cusma-showdown/', '/fr/indexes/cusma-showdown/', '/es/indexes/cusma-showdown/',
  '/en/canada/indexes/canada-goose/', '/fr/canada/indexes/canada-goose/', '/es/canada/indexes/canada-goose/',
  // Le jeu québécois, publié le 2026-08-22 et jamais annoncé aux moteurs.
  '/en/canada/quebec/match/', '/fr/canada/quebec/match/', '/es/canada/quebec/match/',
  '/en/uk/general-election/', '/fr/uk/general-election/', '/es/uk/general-election/',
  '/en/indexes/fraser-interim/', '/fr/indexes/fraser-interim/',
  '/en/sports/nhl/', '/fr/sports/nhl/', '/es/sports/nhl/',
  // France — toute la section manquait, d'où des pages candidat jamais
  // soumises (rapport Bing du 2026-08-04 : /fr/france/candidats/francois-hollande/).
  '/en/france/', '/fr/france/', '/es/france/',
  '/en/france/candidates/', '/fr/france/candidats/', '/es/france/candidatos/',
  // Hubs de partielles — absents jusqu'au 2026-08-04, alors que ce sont les
  // pages les plus mouvantes du site pendant une campagne.
  '/en/canada/byelections/', '/fr/canada/byelections/', '/es/canada/byelections/',
  '/en/canada/ontario/byelections/', '/fr/canada/ontario/byelections/', '/es/canada/ontario/byelections/',
  '/en/uk/byelections/clacton/', '/fr/uk/byelections/clacton/', '/es/uk/byelections/clacton/',
  // Desk interactif — le hub et les quatre simulateurs n'étaient dans aucune
  // des deux listes : `npm run indexnow` ne les a jamais soumis. Leurs sièges
  // sont réancrés à chaque run, donc ils bougent tous les jours.
  '/en/tools/', '/fr/outils/', '/es/herramientas/',
  '/en/tools/quebec-simulator/', '/fr/outils/simulateur-quebec/', '/es/herramientas/simulador-quebec/',
  '/en/tools/canada-simulator/', '/fr/outils/simulateur-canada/', '/es/herramientas/simulador-canada/',
  '/en/tools/ontario-simulator/', '/fr/outils/simulateur-ontario/', '/es/herramientas/simulador-ontario/',
  '/en/tools/us-house-simulator/', '/fr/outils/simulateur-chambre-us/', '/es/herramientas/simulador-camara-us/',
  // Palmarès, partielles et primaires — les trois pages qui portent le plus de
  // contenu neuf et qui n'étaient dans aucune des deux listes. Ajoutées le
  // 2026-09-09, le jour où GA-13 est entré au palmarès (11/12 au lieu de
  // 11/11), où CA-14 et GA-13 sont passés au résultat, et où le suivi des
  // primaires a gagné neuf États. Rien de tout ça n'aurait été annoncé.
  '/en/track-record/', '/fr/track-record/', '/es/track-record/',
  '/en/us/primaries/', '/fr/us/primaires/', '/es/us/primarias/',
  // Présidentielle 2028 — absente de cette liste jusqu'au 2026-11-27, alors que
  // c'est le cycle que cherchent les lecteurs américains après les mi-mandats :
  // 5 sessions engagées américaines en 30 jours (GA4, 27 oct.-25 nov.).
  '/en/us/president/', '/fr/us/presidentielle/', '/es/us/presidencial/',
  '/en/us/approval/', '/fr/us/approbation/', '/es/us/aprobacion/',
  '/en/us/governors-2027/', '/fr/us/gouverneurs-2027/', '/es/us/gobernadores-2027/',
  '/en/us/president/democratic-primary/', '/fr/us/presidentielle/primaire-democrate/', '/es/us/presidencial/primaria-democrata/',
  '/en/us/president/republican-primary/', '/fr/us/presidentielle/primaire-republicaine/', '/es/us/presidencial/primaria-republicana/',
  '/en/us/president/early-states/', '/fr/us/presidentielle/premiers-etats/', '/es/us/presidencial/primeros-estados/',
  '/en/us/specials/ga13/', '/fr/us/specials/ga13/', '/es/us/specials/ga13/',
  '/en/us/specials/ca14/', '/fr/us/specials/ca14/', '/es/us/specials/ca14/',
  '/en/us/specials/fl20/', '/fr/us/specials/fl20/', '/es/us/specials/fl20/',
  '/en/us/specials/tx23/', '/fr/us/specials/tx23/', '/es/us/specials/tx23/',
  // Radar latino — le hub n'a jamais été soumis, alors que la section existe
  // depuis juillet et que son classement est recalculé à chaque run Chambre ou
  // Sénat. Ajouté le 2026-09-11, le jour où l'indice national du vote latino
  // est arrivé sur la page : sans cette ligne, la nouveauté du jour n'aurait
  // été annoncée à personne. Les 621 fiches de course restent hors liste —
  // elles bougent aussi chaque nuit, mais les soumettre toutes chaque jour
  // ferait passer un signal de fraîcheur pour du bruit.
  '/en/us/latino-radar/', '/fr/us/radar-latino/', '/es/us/radar-latino/',
].map((p) => `https://${HOST}${p}`);

/** Desks de partielles individuels, repris du sitemap.
 *
 * Ils changent à chaque run et disparaissent après le scrutin : les lister à la
 * main garantit qu'on en oublie (rapport Bing du 2026-08-04 — Hamilton-Est—Stoney
 * Creek jamais soumise). On les ramasse par motif, donc toute nouvelle course
 * entre automatiquement dans l'envoi par défaut.
 */
const BYELECTION_PATTERN =
  /^https:\/\/vote-scope\.com\/(en|fr|es)\/(canada|canada\/ontario|uk)\/byelections\/[a-z0-9-]+\/$/;

/** Fiches candidat France — même raison : la liste bouge (déclarations,
 *  retraits), et le rapport Bing du 2026-08-04 signalait
 *  /fr/france/candidats/francois-hollande/ jamais soumise. */
const FR_CANDIDATE_PATTERN =
  /^https:\/\/vote-scope\.com\/(en|fr|es)\/france\/(candidates|candidats|candidatos)\/[a-z0-9-]+\/$/;

/** Pages de détail sensibles au temps, reprises du sitemap à chaque envoi. */
const AUTO_PATTERNS = [BYELECTION_PATTERN, FR_CANDIDATE_PATTERN];

function readSitemapUrls() {
  const sm = resolve(ROOT, 'dist', 'sitemap-0.xml');
  if (!existsSync(sm)) {
    console.error(`✗ ${sm} not found — run \`npm run build\` first.`);
    process.exit(1);
  }
  const xml = readFileSync(sm, 'utf-8');
  return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
}

/** IndexNow REFUSE les chemins relatifs, en silence pour le lot entier.
 *
 *  Mesuré le 2026-09-04 : `{"urlList":["/en/us/governors/"]}` → HTTP 422 ;
 *  la même URL en absolu → HTTP 200. Or CURATED ne porte que des chemins
 *  (`'/en/'`, `'/en/us/senate'`, …) et le lot ne passait que parce que les
 *  pages tirées du sitemap, elles, sont absolues : l'API acceptait la requête
 *  et les 86 hubs curatés étaient perdus à chaque envoi. Le script annonçait
 *  « HTTP 200 ✓ » sans avoir soumis ce qu'il existe pour soumettre.
 *
 *  Les entrées déjà absolues passent inchangées (cas du sitemap et de --url). */
function absolute(entry) {
  const value = String(entry).trim();
  if (/^https?:\/\//i.test(value)) return value;
  return `https://${HOST}${value.startsWith('/') ? '' : '/'}${value}`;
}

async function submitBatch(urlList) {
  const body = JSON.stringify({ host: HOST, key: KEY, keyLocation: KEY_LOCATION, urlList });
  const res = await fetch(ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body,
  });
  return res.status;
}

// Journal HORS DÉPÔT, et c'est délibéré. Un fichier suivi qu'aucun mécanisme
// ne commite laisserait le checkout du site sale après CHAQUE soumission — or
// un arbre sale est précisément ce qui a fait échouer le build Cloudflare du
// 2026-09-13 (manifeste global décrivant des fichiers non commités). Le journal
// ne doit pas pouvoir causer l'incident qu'il documente.
//
// Un chemin absolu stable reste lisible depuis n'importe quel checkout de la
// machine, ce qui était le besoin réel : pouvoir confirmer après coup un envoi
// qu'un autre outil a lancé.
const LOG_PATH = process.env.INDEXNOW_LOG
  ?? resolve(homedir(), 'Library/Logs/votescope/indexnow.jsonl');

/**
 * Journalise une soumission, une ligne JSON par tentative.
 *
 * IndexNow ne se relit pas : le service ne rend aucun historique, et une fois
 * le terminal fermé le « HTTP 200 » n'existe plus nulle part.
 *
 * N'échoue JAMAIS la soumission : journaliser est utile, pas essentiel.
 */
function logSubmission(record) {
  try {
    mkdirSync(dirname(LOG_PATH), { recursive: true });
    appendFileSync(LOG_PATH, JSON.stringify(record) + '\n', 'utf8');
  } catch (e) {
    console.error('  (journal non écrit :', e.message, ')');
  }
}

/**
 * Le commit que la PRODUCTION suit, pas le HEAD local.
 *
 * Le site se déploie depuis `origin/main` ; ce script tourne le plus souvent
 * depuis `dev`, dont le HEAD peut porter du code absent de la production.
 * Journaliser ce HEAD attribuerait la soumission au mauvais commit. On
 * interroge donc le remote — et la ref locale `origin/main` ne suffit pas
 * davantage, elle peut être périmée.
 *
 * Reste une approximation honnête : Cloudflare peut n'avoir pas encore bâti ce
 * commit, ou avoir échoué dessus. D'où le nom du champ, `origin_main`, qui dit
 * ce qu'il est et rien de plus.
 */
function originMain() {
  try {
    const out = execFileSync('git', ['ls-remote', 'origin', 'refs/heads/main'],
                             { cwd: ROOT, encoding: 'utf8', timeout: 15000 }).trim();
    return out ? out.split(/\s/)[0].slice(0, 9) : null;
  } catch {
    return null;
  }
}

async function main() {
  const args = process.argv.slice(2);
  let urls;
  if (args[0] === '--all') {
    urls = readSitemapUrls();
    console.log(`Submitting ALL ${urls.length} sitemap URLs…`);
  } else if (args[0] === '--url') {
    urls = args.slice(1);
    console.log(`Submitting ${urls.length} explicit URL(s)…`);
  } else {
    // Curated + tous les desks de partielles présents au sitemap : ces pages
    // naissent et meurent au rythme des scrutins, une liste figée les rate.
    const auto = readSitemapUrls().filter((u) => AUTO_PATTERNS.some((re) => re.test(u)));
    urls = [...new Set([...CURATED, ...auto])];
    console.log(
      `Submitting ${urls.length} curated URLs (${CURATED.length} hubs + ${auto.length} time-sensitive detail pages)…`,
    );
  }

  if (urls.length === 0) {
    console.error('✗ No URLs to submit.');
    process.exit(1);
  }

  const originMainSha = originMain();
  const mode = args[0] === '--all' ? 'all'
    : args[0] === '--url' ? 'explicit'
    : 'curated';
  let failed = false;

  for (let i = 0; i < urls.length; i += BATCH_SIZE) {
    const batch = urls.slice(i, i + BATCH_SIZE).map(absolute);
    const startedAt = new Date().toISOString();
    const numero = i / BATCH_SIZE + 1;
    const trace = {
      submitted_at: startedAt,
      host: HOST,
      endpoint: ENDPOINT,
      mode,
      origin_main: originMainSha,
      batch: numero,
      urls: batch.length,
      url_list_sha256: createHash('sha256').update(batch.join('\n')).digest('hex'),
    };

    // Un échec réseau (DNS, timeout, connexion coupée) n'atteint jamais de
    // statut HTTP. Sans ce catch, la tentative ne laissait AUCUNE trace — le
    // journal taisait exactement les envois qu'on a le plus besoin d'auditer.
    let status = null;
    let erreur = null;
    try {
      status = await submitBatch(batch);
    } catch (e) {
      erreur = e?.message ?? String(e);
    }

    // IndexNow returns 200 (accepted) or 202 (accepted, pending validation).
    const ok = status === 200 || status === 202;
    logSubmission({ ...trace, http_status: status, ok, error: erreur });

    if (erreur) {
      console.error(`  batch ${numero}: ${batch.length} URLs → ÉCHEC RÉSEAU (${erreur}) ✗`);
      failed = true;
      continue;
    }
    console.log(`  batch ${numero}: ${batch.length} URLs → HTTP ${status} ${ok ? '✓' : '✗'}`);
    if (!ok) {
      console.error('  Non-success status. Check key file is live at', KEY_LOCATION);
      failed = true;
    }
  }
  if (failed) process.exitCode = 1;
  console.log('Done.');
}

main().catch((e) => { console.error(e); process.exit(1); });
