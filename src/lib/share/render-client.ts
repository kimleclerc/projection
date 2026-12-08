/**
 * Image d'un scénario dessinée DANS le navigateur du lecteur (forfait gratuit de
 * Cloudflare : pas assez de calcul pour la dessiner sur le serveur).
 *
 * Même carte que sur le serveur (cards.ts → scenarioCard) : satori met en page et
 * transforme le texte en tracés, le navigateur peint le SVG sur un canevas, qui
 * donne le PNG. Chargé seulement au clic : rien ne pèse sur la page avant.
 */
import type { Lang, ShareFormat } from './elections';
import type { SimDoc } from '../mini-sim';
import type { GeoDoc, ScenarioDataCardInput } from './cards';

const FONTS = [
  ['barlow-latin-500-normal.woff', 'Barlow', 500],
  ['barlow-latin-600-normal.woff', 'Barlow', 600],
  ['barlow-latin-700-normal.woff', 'Barlow', 700],
  ['barlow-condensed-latin-700-normal.woff', 'Barlow Condensed', 700],
] as const;
let yogaPret: Promise<unknown> | null = null;
let fontsPret: Promise<ArrayBuffer[]> | null = null;

async function loadBinary(url: string): Promise<ArrayBuffer> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(String(response.status));
  return response.arrayBuffer();
}

/** Prépare satori une seule fois (moteur de mise en page + polices). */
async function engine() {
  const [{ default: satori, init }, { default: yogaUrl }] = await Promise.all([
    import('satori/standalone'), import('satori/yoga.wasm?url'),
  ]);
  yogaPret ??= loadBinary(yogaUrl).then((wasm) => init(wasm)).catch((cause) => {
    yogaPret = null;
    throw cause;
  });
  fontsPret ??= Promise.all(FONTS.map(([file]) => loadBinary(`/og-fonts/${file}`))).catch((cause) => {
    fontsPret = null;
    throw cause;
  });
  const [, fonts] = await Promise.all([yogaPret, fontsPret]);
  return { satori, fonts: FONTS.map(([, name, weight], i) => ({ name, data: fonts[i], weight, style: 'normal' as const })) };
}

/** Arbre satori → SVG → canevas → PNG. */
async function toPng(tree: unknown, w: number, h: number): Promise<Blob> {
  const { satori, fonts } = await engine();
  const svg = await satori(tree as never, { width: w, height: h, fonts });
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await img.decode();
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(img, 0, 0, w, h);
  return new Promise((ok, ko) => canvas.toBlob((b) => (b ? ok(b) : ko(new Error('canvas'))), 'image/png'));
}

export async function renderScenarioPng(fmt: ShareFormat, key: string, lang: Lang, sim: string, currentDoc?: SimDoc): Promise<Blob> {
  const get = async <T>(file: string): Promise<T> => {
    const response = await fetch(`/web_data/${key}/${file}`);
    if (!response.ok) throw new Error(String(response.status));
    return response.json();
  };
  const [{ scenarioCard, SIZE }, doc, geo] = await Promise.all([
    import('./cards'),
    currentDoc ?? get<SimDoc>('simulator.json'),
    get<GeoDoc>('geomap.json').catch(() => undefined),
  ]);
  const { w, h } = SIZE[fmt];
  return toPng(scenarioCard(fmt, { key, lang, doc, geo, sim }), w, h);
}

export async function renderScenarioDataPng(fmt: ShareFormat, lang: Lang, input: ScenarioDataCardInput): Promise<Blob> {
  const { scenarioDataCard, SIZE } = await import('./cards');
  const { w, h } = SIZE[fmt];
  return toPng(scenarioDataCard(fmt, lang, input), w, h);
}

/** Image d'une fiche de circonscription ou de district, à partir des chiffres de la page. */
export async function renderRidingPng(fmt: 'wide' | 'square' | 'story', lang: Lang, payload: import('./cards').RidingCardInput): Promise<Blob> {
  const { ridingCard, SIZE } = await import('./cards');
  const { w, h } = SIZE[fmt];
  return toPng(ridingCard(fmt, lang, payload), w, h);
}

/** Image d'un sondage, à partir des chiffres de la ligne du tableau. */
export async function renderPollPng(fmt: 'wide' | 'square' | 'story', lang: Lang, payload: import('./cards').PollCardInput): Promise<Blob> {
  const { pollCard, SIZE } = await import('./cards');
  const { w, h } = SIZE[fmt];
  return toPng(pollCard(fmt, lang, payload), w, h);
}

/** Image du suivi du vote anticipé US, à partir des chiffres de la page. */
export async function renderEarlyVotePng(fmt: 'wide' | 'square' | 'story', lang: Lang, payload: import('./cards').EarlyVoteCardInput): Promise<Blob> {
  const { earlyVoteCard, SIZE } = await import('./cards');
  const { w, h } = SIZE[fmt];
  return toPng(earlyVoteCard(fmt, lang, payload), w, h);
}

/** Image de l'état d'une chambre le soir du vote, à partir des chiffres que l'îlot affiche. */
export async function renderLiveChamberPng(fmt: 'wide' | 'square' | 'story', lang: Lang, geoUrl: string | null, payload: import('./cards').LiveChamberCardInput): Promise<Blob> {
  const { liveChamberCard, SIZE } = await import('./cards');
  const geo = geoUrl ? await fetch(geoUrl).then((r) => (r.ok ? r.json() : null)).catch(() => null) : null;
  const { w, h } = SIZE[fmt];
  return toPng(liveChamberCard(fmt, payload, geo, lang), w, h);
}

/** Image d'une série de partielles (une ligne par circonscription). */
export async function renderSlatePng(fmt: 'wide' | 'square' | 'story', lang: Lang, payload: import('./cards').SlateCardInput): Promise<Blob> {
  const { slateCard, SIZE } = await import('./cards');
  const { w, h } = SIZE[fmt];
  return toPng(slateCard(fmt, lang, payload), w, h);
}

/** Image d'un appel Fastest Call, à partir de la ligne de la course. */
export async function renderCallPng(fmt: 'wide' | 'square' | 'story', lang: Lang, payload: import('./cards').CallCardInput): Promise<Blob> {
  const { callCard, SIZE } = await import('./cards');
  const { w, h } = SIZE[fmt];
  return toPng(callCard(fmt, lang, payload), w, h);
}

/** Image d'un budget ou d'un de ses profils, à partir des chiffres de la page. */
export async function renderBudgetPng(fmt: 'wide' | 'square' | 'story', lang: Lang, payload: import('./cards').BudgetCardInput): Promise<Blob> {
  const { budgetCard, SIZE } = await import('./cards');
  const { w, h } = SIZE[fmt];
  return toPng(budgetCard(fmt, lang, payload), w, h);
}

/** France: the ranking or the chart with the reader's current filters. */
export async function renderFranceRacePng(fmt: 'wide' | 'square' | 'story', lang: Lang, payload: import('./france-race-card').FranceRaceCardInput): Promise<Blob> {
  const { franceRaceCard } = await import('./france-race-card');
  const { SIZE } = await import('./cards');
  const { w, h } = SIZE[fmt];
  return toPng(franceRaceCard(fmt, lang, payload), w, h);
}

/** France : les chances de chaque candidat (page des chances). */
export async function renderChancesPng(fmt: 'wide' | 'square' | 'story', lang: Lang, payload: import('./cards').ChancesCardInput): Promise<Blob> {
  const { chancesCard, SIZE } = await import('./cards');
  const { w, h } = SIZE[fmt];
  return toPng(chancesCard(fmt, lang, payload), w, h);
}
