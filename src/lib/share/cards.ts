/**
 * Images de partage générées à la volée : un « clip » du module tel qu'il est sur
 * le site (carte, projection, graphique des sondages), comme chez 270toWin ou
 * Polymarket. Pas de titre-affiche : la matière d'abord, le symbole en petit.
 *
 * Fonctions pures qui rendent un arbre satori. Aucune dépendance Node : la même
 * source sert la fonction Cloudflare (functions/og/live) et les essais locaux.
 * Deux formats : paysage 1200 x 630 (X, Facebook, aperçus de liens) et carré
 * 1080 x 1080 (Instagram, téléphones).
 */
import { PARTY_ES } from '../party-names';
import { SHARE_ELECTIONS, type Lang } from './elections';
import { faceOff } from './fr-face';
import { simulate, simulateRidings, decodeState, partyLabel as simPartyLabel, regionLabel, type SimDoc } from '../mini-sim';

export type Format = 'wide' | 'square' | 'story';
export type Node = { type: string; props: Record<string, unknown> };
export const SIZE: Record<Format, { w: number; h: number }> = { wide: { w: 1200, h: 630 }, square: { w: 1080, h: 1080 }, story: { w: 1080, h: 1920 } };

const INK = '#111111';
const INK_2 = '#3b3b3b';
const INK_3 = '#666666';
const RULE = '#d6d6d6';
const PAPER = '#ffffff';
const PAPER_2 = '#f4f4f4';
const SERRE = '#cdb98a';
const VIDE = '#d9d9d9';

export const h = (type: string, style: Record<string, unknown>, ...children: unknown[]): Node => ({
  type,
  props: { style: { display: 'flex', ...style }, children: children.length === 1 ? children[0] : children },
});
const img = (src: string, width: number, height: number, style: Record<string, unknown> = {}): Node =>
  ({ type: 'img', props: { src, width, height, style } });
const b64 = (s: string) => {
  // btoa n'accepte que du Latin-1 : on encode d'abord en UTF-8.
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
};
const svgUri = (svg: string) => `data:image/svg+xml;base64,${b64(svg)}`;
const BRAND = svgUri('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 44 44"><path d="M22 2 A20 20 0 0 0 22 42 Z" fill="#1f77d0"/><path d="M22 2 A20 20 0 0 1 22 42 Z" fill="#c62828"/><path d="M13 13 L31 31 M31 13 L13 31" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/></svg>');

/** Couleur d'un parti mêlée de blanc (mêmes nuances que les tuiles du site). */
export const tint = (hex: string, a: number) => {
  const v = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `#${v.map((x) => Math.round(x * a + 255 * (1 - a)).toString(16).padStart(2, '0')).join('')}`;
};
/** Mêmes seuils que lib/riding-certainty.ts : ≥ 85 % sûr, ≥ 60 % compétitif, sinon serré. */
export const fillFor = (color: string | undefined, p: number | undefined) =>
  !color ? VIDE : p === undefined || p >= 0.85 ? color : p >= 0.6 ? tint(color, 0.52) : SERRE;

const T = {
  fr: { safe: 'Sûr', comp: 'Compétitif', toss: 'Serré', flip: (y: number) => `Change de camp depuis ${y}`, empty: 'Pas d’élection', majority: (n: number) => `${n} pour la majorité`, chances: 'Chances de majorité', seats: 'Sièges projetés', range: 'Fourchette à 80 %', party: 'Parti', asOf: 'Projection du', polls: (n: number | string) => `${n} sondages`, govs: 'Postes de gouverneur projetés', avg: 'Moyenne des sondages', by: 'Par Kim Leclerc', since: 'depuis' },
  en: { safe: 'Safe', comp: 'Competitive', toss: 'Toss-up', flip: (y: number) => `Changes hands since ${y}`, empty: 'No race', majority: (n: number) => `${n} for a majority`, chances: 'Chance of a majority', seats: 'Projected seats', range: '80% range', party: 'Party', asOf: 'Forecast of', polls: (n: number | string) => `${n} polls`, govs: 'Projected governorships', avg: 'Polling average', by: 'By Kim Leclerc', since: 'since' },
  es: { safe: 'Seguro', comp: 'Competitivo', toss: 'Reñido', flip: (y: number) => `Cambia de manos desde ${y}`, empty: 'Sin elección', majority: (n: number) => `${n} para la mayoría`, chances: 'Probabilidad de mayoría', seats: 'Escaños proyectados', range: 'Horquilla al 80 %', party: 'Partido', asOf: 'Proyección del', polls: (n: number | string) => `${n} encuestas`, govs: 'Gobernaciones proyectadas', avg: 'Promedio de encuestas', by: 'Por Kim Leclerc', since: 'desde' },
};

const nf = (n: number, lang: Lang) => n.toLocaleString(lang === 'en' ? 'en-US' : lang === 'es' ? 'es-ES' : 'fr-CA');
const pct = (p: number, lang: Lang) => {
  const v = Math.round(p * 100);
  const s = v >= 100 ? (lang === 'en' ? '>99' : '> 99') : v <= 0 ? (lang === 'en' ? '<1' : '< 1') : String(v);
  // Espace simple : l'espace fine insécable manque à Barlow Condensed (case vide).
  return lang === 'en' ? `${s}%` : `${s} %`;
};
const longDate = (iso: string, lang: Lang) => {
  const out = new Date(`${iso}T12:00:00Z`).toLocaleDateString(
    lang === 'en' ? 'en-US' : lang === 'es' ? 'es-ES' : 'fr-CA', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
  return lang === 'fr' ? out.replace(/^1 /, '1er ') : out;
};

export const partyLabel = (p: { party: string; label_en?: string; label_fr?: string }, lang: Lang) =>
  lang === 'fr' ? (p.label_fr ?? p.label_en ?? p.party) : lang === 'es' ? (PARTY_ES[p.party] ?? p.label_fr ?? p.party) : (p.label_en ?? p.party);

/** Étiquettes trop longues pour la marge du graphique. */
const SHORT: Record<string, Record<Lang, string>> = {
  uk_ld: { fr: 'Lib-dém', en: 'Lib Dem', es: 'Lib-dem' },
};

const seatsOf = (p: any) => Math.round(p.seats_projected ?? p.seats_median ?? p.seats_mean ?? 0);

// ------------------------------------------------------------------ cadre commun

/** En-tête (nom du scrutin, date) et pied (symbole, signature, site) : petits. */
export function frame(fmt: Format, lang: Lang, title: string, sub: string, body: Node, foot: string): Node {
  const { w, h: H } = SIZE[fmt];
  const pad = fmt === 'wide' ? 34 : 44;
  const mark = fmt === 'wide' ? 34 : 46;
  return h('div', { flexDirection: 'column', width: w, height: H, backgroundColor: PAPER, padding: `${pad - 6}px ${pad}px ${pad - 10}px`, fontFamily: 'Barlow', color: INK },
    h('div', { flexDirection: 'column', borderTop: `6px solid ${INK}`, paddingTop: 12 },
      h('div', { justifyContent: 'space-between', alignItems: 'baseline' },
        h('div', { fontSize: fmt === 'wide' ? 30 : 38, fontWeight: 700, lineHeight: 1.05 }, title),
        h('div', { fontSize: fmt === 'wide' ? 17 : 20, fontWeight: 600, color: INK_3 }, whenLine(sub, lang)))),
    h('div', { flexGrow: 1, flexDirection: 'column', marginTop: 10 }, body),
    h('div', { justifyContent: 'space-between', alignItems: 'center', borderTop: `1px solid ${RULE}`, paddingTop: 10, fontSize: fmt === 'wide' ? 16 : 19, fontWeight: 600, color: INK_3 },
      h('div', { flexShrink: 1, marginRight: 16 }, foot),
      h('div', { alignItems: 'center', color: INK_2, flexShrink: 0 },
        img(BRAND, mark, mark),
        h('div', { flexDirection: 'column', marginLeft: 10 },
          h('div', { fontSize: fmt === 'wide' ? 28 : 36, fontWeight: 700, color: INK, lineHeight: 1 }, 'Vote-Scope'),
          h('div', { fontSize: fmt === 'wide' ? 14 : 17, marginTop: 3 }, `${T[lang].by} · vote-scope.com`)))));
}

/** Date du scrutin, étiquetée pour ne pas la confondre avec la date de projection. */
function whenLine(when: string, lang: Lang): string {
  if (!when) return '';
  if (/prochaine|next|próxima/i.test(when)) return ({ fr: 'Prochaine élection : date non fixée', en: 'Next election: date not set', es: 'Próxima elección: sin fecha' } as const)[lang];
  if (/^(Scrutin|Election|Elección)/.test(when)) return when;
  return ({ fr: `Scrutin : ${when}`, en: `Election: ${when}`, es: `Elección: ${when}` } as const)[lang];
}

// ------------------------------------------------------------------ barre des sièges

interface Seat { key: string; label: string; color: string; n: number }

/** Décompte par certitude, ligne de majorité — la grammaire de 270toWin. */
function seatBar(lang: Lang, width: number, ridings: { winner: string | null; p?: number }[], parties: any[], majority: number, flipYear: number | string | null, big: boolean, tiers?: [string, string, string]): Node {
  const t = T[lang];
  const total = ridings.length;
  const color: Record<string, string> = Object.fromEntries(parties.map((p) => [p.party, p.color]));
  const label: Record<string, string> = Object.fromEntries(parties.map((p) => [p.party, partyLabel(p, lang)]));
  const c: Record<string, { safe: number; comp: number; toss: number }> = {};
  let toss = 0;
  for (const r of ridings) {
    if (!r.winner) { toss++; continue; }
    const tier = r.p === undefined || r.p >= 0.85 ? 'safe' : r.p >= 0.6 ? 'comp' : 'toss';
    (c[r.winner] ||= { safe: 0, comp: 0, toss: 0 })[tier]++;
    if (tier === 'toss') toss++;
  }
  const seats = (k: string) => (c[k]?.safe ?? 0) + (c[k]?.comp ?? 0) + (c[k]?.toss ?? 0);
  const order = Object.keys(c).filter((k) => seats(k) > 0).sort((a, b) => seats(b) - seats(a));
  const duel = order.length >= 2 && seats(order[0]) + seats(order[1]) >= 0.97 * total;
  const side = (k: string, rev = false): Seat[] => {
    const s = [{ key: `${k}s`, label: '', color: color[k], n: c[k].safe }, { key: `${k}c`, label: '', color: tint(color[k], 0.52), n: c[k].comp }];
    return rev ? s.reverse() : s;
  };
  const segs: Seat[] = duel
    ? [...side(order[0]), { key: 't', label: '', color: SERRE, n: toss }, ...side(order[1], true), ...order.slice(2).flatMap((k) => side(k))]
    : [...order.flatMap((k) => side(k)), { key: 't', label: '', color: SERRE, n: toss }];
  const head = duel ? [order[0], order[1]] : order.slice(0, 4);
  const numSize = big ? 64 : 50;
  const x = (majority / total) * width;
  return h('div', { flexDirection: 'column', width },
    h('div', { justifyContent: duel ? 'space-between' : 'flex-start', alignItems: 'baseline' },
      ...head.map((k, i) => h('div', { alignItems: 'baseline', marginRight: duel ? 0 : 28, flexDirection: duel && i === 1 ? 'row-reverse' : 'row' },
        h('div', { fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: numSize, lineHeight: 1, color: color[k] }, String(seats(k))),
        h('div', { fontSize: big ? 24 : 20, fontWeight: 700, color: color[k], margin: duel && i === 1 ? '0 10px 0 0' : '0 0 0 10px' }, label[k])))),
    h('div', { position: 'relative', width, height: 30, marginTop: 8, backgroundColor: RULE },
      ...segs.filter((s) => s.n > 0).map((s) => h('div', {
        width: (s.n / total) * width, height: 30, backgroundColor: s.color, alignItems: 'center', justifyContent: 'center',
        color: '#fff', fontSize: 15, fontWeight: 700,
      }, (s.n / total) * width > 34 ? String(s.n) : '')),
      h('div', { position: 'absolute', left: x - 1, top: -6, width: 2, height: 42, backgroundColor: INK })),
    h('div', { justifyContent: 'space-between', marginTop: 10, fontSize: 15, fontWeight: 600, color: INK_3 },
      legend(lang, head.map((k) => color[k]), flipYear, false, tiers),
      h('div', { color: INK_2 }, t.majority(majority))));
}

function legend(lang: Lang, colors: string[], flipYear: number | string | null, empty: boolean, tiers?: [string, string, string]): Node {
  const t = T[lang];
  const [l1, l2, l3] = tiers ?? [t.safe, t.comp, t.toss];
  const sw = (fills: string[], text: string, hatch = false) => h('div', { alignItems: 'center', marginRight: 16 },
    ...fills.map((f) => h('div', { width: 13, height: 13, backgroundColor: f, marginRight: 3, ...(hatch ? { backgroundImage: 'repeating-linear-gradient(45deg, rgba(0,0,0,.5) 0 2px, transparent 2px 5px)' } : {}) })), // design-ok : hachure de légende (bascule), pas un dégradé
    h('div', { marginLeft: 3 }, text));
  const two = colors.slice(0, 2);
  return h('div', { alignItems: 'center', flexWrap: 'wrap' },
    sw(two, l1), sw(two.map((c) => tint(c, 0.52)), l2), sw([SERRE], l3),
    ...(flipYear ? [sw([PAPER_2], typeof flipYear === 'string' ? flipYear : t.flip(flipYear), true)] : []),
    ...(empty ? [sw([VIDE], t.empty)] : []));
}

// ------------------------------------------------------------------ carte

export interface GeoDoc { viewBox: [number, number, number, number]; panels: any[]; paths: Record<string, Record<string, string>> }

/** La carte (vraie carte + médaillons) en SVG : couleurs, hachures, cadres. Les
 *  titres des médaillons sont posés par satori par-dessus (resvg n'a pas de police). */
function mapSvg(geo: GeoDoc, fill: (id: string) => string, changed: (id: string) => boolean): string {
  const [, , W, H] = geo.viewBox;
  const parts: string[] = [`<defs><pattern id="hh" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1.4" height="3" fill="rgba(0,0,0,.26)"/></pattern>`];
  for (const p of geo.panels) parts.push(`<clipPath id="c${p.id}"><rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}"/></clipPath>`);
  parts.push('</defs>');
  for (const p of geo.panels) {
    parts.push(`<g clip-path="url(#c${p.id})">`);
    if (!p.main) parts.push(`<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" fill="${PAPER_2}"/>`);
    for (const [id, d] of Object.entries(geo.paths[p.id] ?? {})) {
      parts.push(`<path d="${d}" fill="${fill(id)}" stroke="#fff" stroke-width="0.45"/>`);
      if (changed(id)) parts.push(`<path d="${d}" fill="url(#hh)"/>`);
    }
    parts.push('</g>');
    if (!p.main) parts.push(`<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" fill="none" stroke="#bdbdbd" stroke-width="0.8"/>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}">${parts.join('')}</svg>`;
}

/** Un seul panneau (carte principale ou médaillon) en SVG, recadré sur lui-même. */
function panelSvg(geo: GeoDoc, p: any, fill: (id: string) => string, changed: (id: string) => boolean): string {
  const parts: string[] = [`<defs><pattern id="hh" width="3" height="3" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1.4" height="3" fill="rgba(0,0,0,.26)"/></pattern></defs>`];
  if (!p.main) parts.push(`<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" fill="${PAPER_2}"/>`);
  for (const [id, d] of Object.entries(geo.paths[p.id] ?? {})) {
    parts.push(`<path d="${d}" fill="${fill(id)}" stroke="#fff" stroke-width="0.45"/>`);
    if (changed(id)) parts.push(`<path d="${d}" fill="url(#hh)"/>`);
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${p.x} ${p.y} ${p.w} ${p.h}">${parts.join('')}</svg>`;
}

/** Carte au format story (vertical) : la carte principale sur toute la largeur,
 *  les médaillons en grille dessous, chacun avec son titre. */
function storyMap(geo: GeoDoc, fill: (id: string) => string, changed: (id: string) => boolean, width: number, height: number, lang: Lang): Node {
  const main = geo.panels.find((p: any) => p.main);
  // Les encarts (Alaska, Hawaï) restent posés DANS la carte principale.
  const encarts = geo.panels.filter((p: any) => !p.main && p.encart);
  const meds = geo.panels.filter((p: any) => !p.main && !p.encart);
  const cols = 2;
  const rows = Math.ceil(meds.length / cols);
  const gap = 10;
  const km = width / main.w;
  const mainH = Math.min(main.h * km, height * (meds.length ? 0.52 : 0.9));
  const k = mainH / main.h;
  const mw = main.w * k;
  const cellW = (width - gap) / cols;
  const cellH = rows ? Math.min((height - mainH - gap * (rows + 1)) / rows, cellW * 0.75) : 0;
  const titre = (p: any) => (lang === 'en' ? p.title_en : lang === 'es' ? p.title_es : p.title_fr);
  const label = (p: any, left: number, top: number) => h('div', { position: 'absolute', left: left + 3, top: top + 2, padding: '1px 5px', backgroundColor: 'rgba(255,255,255,.9)', fontSize: 18, fontWeight: 700, color: INK }, titre(p));
  return h('div', { position: 'relative', width, height: mainH + (rows ? gap + rows * (cellH + gap) : 0) },
    img(svgUri(panelSvg(geo, main, fill, changed)), Math.round(mw), Math.round(mainH), { position: 'absolute', left: (width - mw) / 2, top: 0 }),
    ...encarts.map((p: any) => img(svgUri(panelSvg(geo, p, fill, changed)), Math.round(p.w * k), Math.round(p.h * k), { position: 'absolute', left: (width - mw) / 2 + p.x * k, top: p.y * k })),
    ...meds.flatMap((p: any, i: number) => {
      const left = (i % cols) * (cellW + gap);
      const top = mainH + gap + Math.floor(i / cols) * (cellH + gap);
      // le médaillon garde ses proportions dans sa case
      const s2 = Math.min(cellW / p.w, cellH / p.h);
      return [
        img(svgUri(panelSvg(geo, p, fill, changed)), Math.round(p.w * s2), Math.round(p.h * s2), { position: 'absolute', left, top }),
        label(p, left, top),
      ];
    }));
}

export interface MapCardInput {
  key: string;
  lang: Lang;
  latest: any;          // web_data/<clé>/latest.json
  geo: GeoDoc;          // web_data/<clé>/geomap.json
}

/** Pied de carte : date du calcul ; passé le jour du vote, c'est la projection de la veille. */
function asOfLine(key: string, lang: Lang, latest: any): string {
  const t = T[lang];
  const el = SHARE_ELECTIONS[key];
  const run = latest.meta.run_date as string;
  const today = new Date().toISOString().slice(0, 10);
  const veille = el.date && run < el.date && today >= el.date;
  const base = veille
    ? ({ fr: `Projection de la veille du vote (${longDate(run, lang)})`, en: `Eve-of-election forecast (${longDate(run, lang)})`, es: `Proyección de la víspera (${longDate(run, lang)})` } as const)[lang]
    : `${t.asOf} ${longDate(run, lang)}`;
  return `${base}${latest.meta.n_polls ? ` · ${t.polls(nf(latest.meta.n_polls, lang))}` : ''}`;
}

export function mapCard(fmt: Format, { key, lang, latest, geo }: MapCardInput): Node {
  const baselineYear = SHARE_ELECTIONS[key].baselineYear;
  const t = T[lang];
  const el = SHARE_ELECTIONS[key];
  const { w, h: H } = SIZE[fmt];
  const pad = fmt === 'wide' ? 34 : 44;
  const inner = w - pad * 2;
  const color: Record<string, string> = Object.fromEntries(latest.parties.map((p: any) => [p.party, p.color]));
  const byId = new Map<string, any>(latest.ridings.map((r: any) => [String(r.riding_id).padStart(5, '0'), r]));
  const fill = (id: string) => {
    const r = byId.get(id);
    return r ? fillFor(color[r.projection?.winner], r.projection?.p_winner) : VIDE;
  };
  const changed = (id: string) => {
    const r = byId.get(id);
    const was = r?.baseline_result?.winner ?? r?.incumbent_party;
    return !!(r && was && r.projection?.winner && was !== r.projection.winner && (r.projection.p_winner ?? 0) >= 0.5);
  };
  const ridings = latest.ridings.map((r: any) => ({ winner: r.projection?.winner ?? null, p: r.projection?.p_winner }));
  const parties = [...latest.parties].sort((a: any, b: any) => seatsOf(b) - seatsOf(a));
  const lead = parties[0];

  // Au-dessus de la carte : la barre des sièges (chambre complète) ou une ligne de chances.
  const top = el.fullChamber
    ? seatBar(lang, inner, ridings, parties, latest.meta.majority_threshold ?? Math.floor(ridings.length / 2) + 1, baselineYear, fmt !== 'wide')
    : h('div', { flexDirection: 'column' },
      h('div', { alignItems: 'baseline', fontSize: 22, fontWeight: 700 },
        ...(key === 'us-governor'
          ? [h('div', { color: INK_2, marginRight: 14 }, t.govs), ...parties.slice(0, 2).map((p: any) => h('div', { color: p.color, marginRight: 16, alignItems: 'baseline' },
            h('div', { fontFamily: 'Barlow Condensed', fontSize: 46, marginRight: 8 }, String(seatsOf(p))), partyLabel(p, lang)))]
          : [h('div', { color: INK_2, marginRight: 14 }, t.chances), ...parties.slice(0, 2).map((p: any) => h('div', { color: p.color, marginRight: 16, alignItems: 'baseline' },
            h('div', { fontFamily: 'Barlow Condensed', fontSize: 46, marginRight: 8 }, pct(p.p_majority ?? 0, lang)), partyLabel(p, lang)))])),
      h('div', { marginTop: 6, fontSize: 15, fontWeight: 600, color: INK_3 }, legend(lang, parties.slice(0, 2).map((p: any) => p.color), baselineYear, true)));

  const [, , GW, GH] = geo.viewBox;
  const topH = el.fullChamber ? (fmt !== 'wide' ? 150 : 128) : 96;
  const boxH = H - pad * 2 - 60 - topH - 70;
  const k = Math.min(inner / GW, boxH / GH);
  const mw = Math.round(GW * k);
  const mh = Math.round(GH * k);
  const titres = geo.panels.filter((p: any) => !p.main).map((p: any) => h('div', {
    position: 'absolute', left: p.x * k + 3, top: p.y * k + 2, padding: '1px 4px', backgroundColor: 'rgba(255,255,255,.88)',
    fontSize: fmt === 'wide' ? 12 : 14, fontWeight: 700, color: INK,
  }, lang === 'en' ? p.title_en : lang === 'es' ? p.title_es : p.title_fr));

  const body = h('div', { flexDirection: 'column', flexGrow: 1 },
    top,
    h('div', { flexGrow: 1, justifyContent: 'center', alignItems: fmt === 'story' ? 'flex-start' : 'center', marginTop: 12 },
      fmt !== 'wide'
        ? storyMap(geo, fill, changed, inner, H - pad * 2 - 60 - topH - 90, lang)
        : h('div', { position: 'relative', width: mw, height: mh },
          img(svgUri(mapSvg(geo, fill, changed)), mw, mh, { position: 'absolute', left: 0, top: 0 }),
          ...titres)));
  return frame(fmt, lang, `${el.name[lang]}`, el.when[lang], body, asOfLine(key, lang, latest));
}

// ------------------------------------------------------------------ projection

export function projectionCard(fmt: Format, { key, lang, latest }: { key: string; lang: Lang; latest: any }): Node {
  if (key === 'spain' && latest.blocs && latest.national) return spainCard(fmt, { key, lang, latest });
  if (key === 'us-approval' && latest.series) return approvalCard(fmt, { key, lang, latest });
  if (key === 'us-governor-2027' && latest.races) return governors2027Card(fmt, { key, lang, latest });
  if (key === 'us-president' && latest.primary) return primaryCard(fmt, { key, lang, latest });
  if ((key === 'us-president-dem' || key === 'us-president-rep') && latest.primary) return partyPrimaryCard(fmt, { key, lang, latest });
  if (key === 'us-president-early' && latest.primary) return earlyStatesCard(fmt, { key, lang, latest });
  const t = T[lang];
  const el = SHARE_ELECTIONS[key];
  const { w } = SIZE[fmt];
  const pad = fmt === 'wide' ? 34 : 44;
  const inner = w - pad * 2;
  const parties = [...latest.parties].sort((a: any, b: any) => seatsOf(b) - seatsOf(a)).filter((p: any) => seatsOf(p) > 0 || (p.p_majority ?? 0) > 0.01).slice(0, fmt === 'wide' ? 4 : 6);
  const total = latest.meta.total_seats ?? parties.reduce((s: number, p: any) => s + seatsOf(p), 0);
  const majority = latest.meta.majority_threshold ?? Math.floor(total / 2) + 1;
  const big = fmt !== 'wide';
  const row = (p: any) => h('div', { alignItems: 'center', borderBottom: `1px solid ${RULE}`, padding: fmt === 'story' ? '22px 0' : big ? '16px 0' : '9px 0' },
    h('div', { width: 8, height: big ? 40 : 32, backgroundColor: p.color, marginRight: 14 }),
    h('div', { flexGrow: 1, fontSize: big ? 30 : 26, fontWeight: 700 }, partyLabel(p, lang)),
    h('div', { width: 170, justifyContent: 'flex-end', fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: big ? 60 : 50, lineHeight: 1, color: p.color }, String(seatsOf(p))),
    h('div', { width: 150, justifyContent: 'flex-end', fontSize: 20, fontWeight: 600, color: INK_3 },
      p.seats_ci_low_80 != null ? `${Math.round(p.seats_ci_low_80)}–${Math.round(p.seats_ci_high_80)}` : '—'),
    h('div', { width: 170, justifyContent: 'flex-end', fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: big ? 50 : 42, lineHeight: 1 }, pct(p.p_majority ?? 0, lang)));
  const head = h('div', { alignItems: 'center', borderBottom: `1px solid ${INK}`, paddingBottom: 6, fontSize: 15, fontWeight: 600, color: INK_3 },
    h('div', { flexGrow: 1, marginLeft: 22 }, t.party),
    h('div', { width: 170, justifyContent: 'flex-end' }, t.seats),
    h('div', { width: 150, justifyContent: 'flex-end' }, t.range),
    h('div', { width: 170, justifyContent: 'flex-end' }, t.chances));
  // Barre des sièges projetés avec la ligne de majorité.
  const bar = h('div', { position: 'relative', width: inner, height: 26, marginTop: 18, backgroundColor: RULE },
    ...parties.map((p: any) => h('div', { width: (seatsOf(p) / total) * inner, height: 26, backgroundColor: p.color })),
    h('div', { position: 'absolute', left: (majority / total) * inner - 1, top: -6, width: 2, height: 38, backgroundColor: INK }));
  const body = h('div', { flexDirection: 'column', flexGrow: 1, justifyContent: fmt === 'wide' ? 'flex-start' : 'center', paddingTop: big ? 10 : 18 },
    h('div', { fontSize: big ? 52 : 40, fontWeight: 700, lineHeight: 1.05, marginBottom: big ? 34 : 16 }, el.question[lang]),
    head, ...parties.map(row), bar,
    h('div', { marginTop: 8, fontSize: 15, fontWeight: 600, color: INK_2 }, t.majority(majority)));
  return frame(fmt, lang, el.name[lang], el.when[lang], body, asOfLine(key, lang, latest));
}

// ------------------------------------------------------------------ Espagne (Congrès, blocs)

const ES_T = {
  fr: { bloc: 'PP + Vox', maj: (p: string) => `Majorité absolue dans ${p} des simulations`, seats: 'Sièges projetés', range: 'Fourchette à 80 %', vote: 'Voix', line: '176 pour la majorité absolue', inv: 'Bloc d’investiture de Sánchez (2023)' },
  en: { bloc: 'PP + Vox', maj: (p: string) => `Majority in ${p} of simulations`, seats: 'Projected seats', range: '80% range', vote: 'Vote', line: '176 for a majority', inv: 'Sánchez’s 2023 investiture bloc' },
  es: { bloc: 'PP + Vox', maj: (p: string) => `Mayoría absoluta en el ${p} de las simulaciones`, seats: 'Escaños proyectados', range: 'Horquilla al 80 %', vote: 'Voto', line: '176 para la mayoría absoluta', inv: 'Bloque de investidura de Sánchez (2023)' },
} as const;

/** Espagne : la question est un bloc (PP + Vox), pas un parti seul. */
function spainCard(fmt: Format, { key, lang, latest }: { key: string; lang: Lang; latest: any }): Node {
  const t = ES_T[lang];
  const el = SHARE_ELECTIONS[key];
  const { w } = SIZE[fmt];
  const pad = fmt === 'wide' ? 34 : 44;
  const inner = w - pad * 2;
  const big = fmt !== 'wide';
  const nat = latest.national as Record<string, any>;
  const meta = (k: string) => latest.parties.find((p: any) => p.party === k) ?? { party: k, color: '#999999' };
  const order = Object.keys(nat).sort((a, b) => nat[b].seats_median - nat[a].seats_median).slice(0, fmt === 'wide' ? 4 : 6);
  const pp = latest.blocs.pp_vox;
  const dec = (v: number) => (lang === 'en' ? v.toFixed(1) : v.toFixed(1).replace('.', ','));
  const row = (k: string) => {
    const p = meta(k);
    return h('div', { alignItems: 'center', borderBottom: `1px solid ${RULE}`, padding: fmt === 'story' ? '20px 0' : big ? '14px 0' : '4px 0' },
      h('div', { width: 8, height: big ? 40 : 26, backgroundColor: p.color, marginRight: 14 }),
      h('div', { flexGrow: 1, fontSize: big ? 30 : 26, fontWeight: 700 }, partyLabel(p, lang)),
      h('div', { width: 150, justifyContent: 'flex-end', fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: big ? 58 : 40, lineHeight: 1, color: p.color }, String(nat[k].seats_median)),
      h('div', { width: 150, justifyContent: 'flex-end', fontSize: 20, fontWeight: 600, color: INK_3 }, `${nat[k].seats_p10}–${nat[k].seats_p90}`),
      h('div', { width: 120, justifyContent: 'flex-end', fontSize: big ? 26 : 22, fontWeight: 600, color: INK_2 }, lang === 'en' ? `${dec(nat[k].vote_mean)}%` : `${dec(nat[k].vote_mean)} %`));
  };
  const head = h('div', { alignItems: 'center', borderBottom: `1px solid ${INK}`, paddingBottom: 6, fontSize: 15, fontWeight: 600, color: INK_3 },
    h('div', { flexGrow: 1, marginLeft: 22 }, T[lang].party),
    h('div', { width: 150, justifyContent: 'flex-end' }, t.seats),
    h('div', { width: 150, justifyContent: 'flex-end' }, t.range),
    h('div', { width: 120, justifyContent: 'flex-end' }, t.vote));
  // Barre : PP puis Vox depuis la gauche, ligne des 176.
  const ppW = (nat.pp.seats_median / 350) * inner;
  const voxW = (nat.vox.seats_median / 350) * inner;
  const bar = h('div', { position: 'relative', width: inner, height: big ? 30 : 20, marginTop: big ? 18 : 10, backgroundColor: RULE },
    h('div', { width: ppW, height: big ? 30 : 20, backgroundColor: meta('pp').color }),
    h('div', { width: voxW, height: big ? 30 : 20, backgroundColor: meta('vox').color }),
    h('div', { position: 'absolute', left: (176 / 350) * inner - 1, top: -6, width: 3, height: big ? 42 : 32, backgroundColor: INK }));
  const hero = h('div', { alignItems: 'baseline', marginBottom: big ? 26 : 8 },
    h('div', { fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: big ? 120 : 64, lineHeight: 1, color: INK }, pct(pp.p_majority, lang)),
    h('div', { flexDirection: 'column', marginLeft: 18, flexShrink: 1 },
      h('div', { fontSize: big ? 30 : 24, fontWeight: 700 }, `${t.bloc}${lang === 'fr' ? ' : ' : ': '}${pp.median} (${pp.p10}–${pp.p90})`),
      h('div', { fontSize: big ? 22 : 18, fontWeight: 600, color: INK_2 }, t.maj(pct(pp.p_majority, lang)))));
  const body = h('div', { flexDirection: 'column', flexGrow: 1, justifyContent: fmt === 'wide' ? 'flex-start' : 'center', paddingTop: big ? 10 : 2 },
    h('div', { fontSize: big ? 50 : 30, fontWeight: 700, lineHeight: 1.05, marginBottom: big ? 24 : 4 }, el.question[lang]),
    hero, head, ...order.map(row), bar,
    h('div', { marginTop: 8, fontSize: 15, fontWeight: 600, color: INK_2 }, t.line));
  return frame(fmt, lang, el.name[lang], el.when[lang], body, asOfLine(key, lang, latest));
}

// ------------------------------------------------------------------ présidentielle américaine (primaires)

const PRIM_T = {
  fr: { dem: 'Primaire démocrate', rep: 'Primaire républicaine', avg: 'Moyenne des sondages, tendance sur 30 jours', foot: (n: string, d: string) => `${n} sondages de primaire · Moyenne du ${d}` },
  en: { dem: 'Democratic primary', rep: 'Republican primary', avg: 'Polling average, 30-day trend', foot: (n: string, d: string) => `${n} primary polls · Average of ${d}` },
  es: { dem: 'Primarias demócratas', rep: 'Primarias republicanas', avg: 'Promedio de encuestas, tendencia a 30 días', foot: (n: string, d: string) => `${n} encuestas de primarias · Promedio del ${d}` },
} as const;

/** Présidentielle US, phase des primaires : les deux courses côte à côte. */
function primaryCard(fmt: Format, { key, lang, latest }: { key: string; lang: Lang; latest: any }): Node {
  const t = PRIM_T[lang];
  const el = SHARE_ELECTIONS[key];
  const big = fmt !== 'wide';
  const n = fmt === 'story' ? 7 : big ? 6 : 5;
  const dec = (v: number) => (lang === 'en' ? v.toFixed(0) : v.toFixed(0));
  const trend = (v: number) => (Math.abs(v) < 0.5 ? '=' : `${v > 0 ? '+' : '−'}${(lang === 'en' ? Math.abs(v).toFixed(1) : Math.abs(v).toFixed(1).replace('.', ','))}`);
  const col = (party: any, title: string) => {
    const rows = (party.standings as any[]).slice(0, n);
    const max = Math.max(...rows.map((r) => r.share), 1);
    const colW = fmt === 'wide' ? 553 : SIZE[fmt].w - 88;
    const nameW = big ? 300 : 190;
    const barW = colW - nameW - 70 - 64 - 10;
    return h('div', { flexDirection: 'column', width: colW, flexShrink: 0, marginRight: fmt === 'wide' ? 26 : 0, marginBottom: fmt === 'wide' ? 0 : 28 },
      h('div', { fontSize: big ? 30 : 24, fontWeight: 700, color: party.color, borderBottom: `3px solid ${party.color}`, paddingBottom: 6, marginBottom: 6 }, title),
      ...rows.map((r) => h('div', { alignItems: 'center', padding: fmt === 'story' ? '12px 0' : big ? '7px 0' : '4px 0', borderBottom: `1px solid ${RULE}` },
        h('div', { width: nameW, flexShrink: 0, fontSize: big ? 25 : 20, fontWeight: 700 }, r.name),
        h('div', { width: barW, flexShrink: 0, height: big ? 18 : 14, backgroundColor: PAPER_2, marginRight: 10 },
          h('div', { width: Math.round((r.share / max) * barW), height: big ? 18 : 14, backgroundColor: party.color })),
        h('div', { width: 70, flexShrink: 0, justifyContent: 'flex-end', fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: big ? 38 : 30, lineHeight: 1 }, `${dec(r.share)}`),
        h('div', { width: 64, flexShrink: 0, justifyContent: 'flex-end', fontSize: big ? 19 : 15, fontWeight: 600, color: r.trend > 0.5 ? '#2e7d32' : r.trend < -0.5 ? '#b71c1c' : INK_3 }, trend(r.trend)))));
  };
  const p = latest.primary;
  const body = h('div', { flexDirection: 'column', flexGrow: 1, justifyContent: fmt === 'wide' ? 'flex-start' : 'center' },
    h('div', { fontSize: big ? 50 : 34, fontWeight: 700, lineHeight: 1.05 }, el.question[lang]),
    h('div', { fontSize: big ? 22 : 17, fontWeight: 600, color: INK_2, marginTop: 6, marginBottom: big ? 26 : 12 }, t.avg),
    h('div', { flexDirection: fmt === 'wide' ? 'row' : 'column' }, col(p.dem, t.dem), col(p.rep, t.rep)));
  return frame(fmt, lang, el.name[lang], el.when[lang], body, t.foot(nf(latest.meta.n_primary_polls, lang), longDate(latest.meta.run_date, lang)));
}

/** Une seule primaire, plus de noms que la carte à deux colonnes. */
function partyPrimaryCard(fmt: Format, { key, lang, latest }: { key: string; lang: Lang; latest: any }): Node {
  const t = PRIM_T[lang];
  const el = SHARE_ELECTIONS[key];
  const party = latest.primary[key.endsWith('-dem') ? 'dem' : 'rep'];
  const big = fmt !== 'wide';
  const n = fmt === 'story' ? 14 : big ? 10 : 7;
  const rows = (party.standings as any[]).filter((r) => r.share >= 1).slice(0, n);
  const max = Math.max(...rows.map((r) => r.share), 1);
  const colW = SIZE[fmt].w - (fmt === 'wide' ? 68 : 88);
  const nameW = big ? 380 : 330;
  const barW = colW - nameW - 90 - 70 - 10;
  const one = (v: number) => (lang === 'en' ? v.toFixed(1) : v.toFixed(1).replace('.', ','));
  const trend = (v: number) => (Math.abs(v) < 0.5 ? '=' : `${v > 0 ? '+' : '−'}${one(Math.abs(v))}`);
  const body = h('div', { flexDirection: 'column', flexGrow: 1, justifyContent: fmt === 'wide' ? 'flex-start' : 'center' },
    h('div', { fontSize: big ? 50 : 34, fontWeight: 700, lineHeight: 1.05 }, el.question[lang]),
    h('div', { fontSize: big ? 22 : 17, fontWeight: 600, color: INK_2, marginTop: 6, marginBottom: big ? 22 : 10 }, t.avg),
    ...rows.map((r) => h('div', { alignItems: 'center', padding: fmt === 'story' ? '12px 0' : big ? '8px 0' : '3px 0', borderBottom: `1px solid ${RULE}`, color: r.status === 'ineligible' ? INK_3 : INK },
      h('div', { width: nameW, flexShrink: 0, fontSize: big ? 26 : 20, fontWeight: 700 }, r.name),
      h('div', { width: barW, flexShrink: 0, height: big ? 18 : 13, backgroundColor: PAPER_2, marginRight: 10 },
        h('div', { width: Math.round((r.share / max) * barW), height: big ? 18 : 13, backgroundColor: r.status === 'ineligible' ? VIDE : party.color })),
      h('div', { width: 90, flexShrink: 0, justifyContent: 'flex-end', fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: big ? 38 : 28, lineHeight: 1 }, one(r.share)),
      h('div', { width: 70, flexShrink: 0, justifyContent: 'flex-end', fontSize: big ? 19 : 15, fontWeight: 600, color: r.trend > 0.5 ? '#2e7d32' : r.trend < -0.5 ? '#b71c1c' : INK_3 }, trend(r.trend)))));
  return frame(fmt, lang, el.name[lang], el.when[lang], body, t.foot(nf(party.n_polls, lang), longDate(latest.meta.run_date, lang)));
}

const EARLY_NAMES: Record<string, Record<Lang, string>> = {
  IA: { fr: 'Iowa', en: 'Iowa', es: 'Iowa' },
  NH: { fr: 'New Hampshire', en: 'New Hampshire', es: 'Nuevo Hampshire' },
  SC: { fr: 'Caroline du Sud', en: 'South Carolina', es: 'Carolina del Sur' },
  NV: { fr: 'Nevada', en: 'Nevada', es: 'Nevada' },
};
const EARLY_T = {
  fr: { dem: 'Démocrates', rep: 'Républicains', none: 'Aucun sondage', polls: (n: number) => `${n} sondage${n > 1 ? 's' : ''}`, foot: (d: string) => `Moyenne des sondages d’État · ${d}` },
  en: { dem: 'Democrats', rep: 'Republicans', none: 'No poll yet', polls: (n: number) => `${n} poll${n > 1 ? 's' : ''}`, foot: (d: string) => `State polling averages · ${d}` },
  es: { dem: 'Demócratas', rep: 'Republicanos', none: 'Sin encuestas', polls: (n: number) => `${n} encuesta${n > 1 ? 's' : ''}`, foot: (d: string) => `Promedios de encuestas estatales · ${d}` },
} as const;

/** Premiers États : chaque moyenne avec le nombre de sondages derrière elle. */
function earlyStatesCard(fmt: Format, { key, lang, latest }: { key: string; lang: Lang; latest: any }): Node {
  const t = EARLY_T[lang];
  const el = SHARE_ELECTIONS[key];
  const early = latest.primary.early_states ?? {};
  const states = ['IA', 'NH', 'SC', 'NV'].filter((s) => early[s]);
  const big = fmt !== 'wide';
  const cols = fmt === 'wide' ? 4 : fmt === 'square' ? 2 : 1;
  const inner = SIZE[fmt].w - (fmt === 'wide' ? 68 : 88);
  const cellW = Math.floor((inner - cols * 18) / cols);
  const one = (v: number) => (lang === 'en' ? v.toFixed(0) : v.toFixed(0));
  const partyBlock = (st: string, party: 'us_dem' | 'us_rep') => {
    const e = early[st][party];
    const color = party === 'us_dem' ? '#1f77d0' : '#c62828';
    return h('div', { flexDirection: 'column', marginTop: big ? 12 : 8 },
      h('div', { fontSize: big ? 19 : 14, fontWeight: 700, color, borderBottom: `2px solid ${color}`, paddingBottom: 3, marginBottom: 4 },
        `${party === 'us_dem' ? t.dem : t.rep}${e ? ` · ${t.polls(e.n_polls)}` : ''}`),
      ...(e ? e.top.slice(0, fmt === 'wide' ? 3 : 3).map((c: any) => h('div', { justifyContent: 'space-between', fontSize: big ? 24 : 17, fontWeight: 600, padding: '2px 0' },
        h('div', {}, c.short_label), h('div', { fontFamily: 'Barlow Condensed', fontWeight: 700 }, one(c.share))))
        : [h('div', { fontSize: big ? 20 : 15, color: INK_3 }, t.none)]));
  };
  const cells = states.map((st) => h('div', { flexDirection: 'column', width: cellW, flexShrink: 0, marginRight: 18, marginBottom: big ? 22 : 0 },
    h('div', { fontSize: big ? 32 : 24, fontWeight: 700 }, EARLY_NAMES[st][lang]),
    partyBlock(st, 'us_rep'), partyBlock(st, 'us_dem')));
  const body = h('div', { flexDirection: 'column', flexGrow: 1, justifyContent: fmt === 'wide' ? 'flex-start' : 'center' },
    h('div', { fontSize: big ? 50 : 34, fontWeight: 700, lineHeight: 1.05, marginBottom: big ? 22 : 12 }, el.question[lang]),
    h('div', { flexDirection: 'row', flexWrap: 'wrap' }, ...cells));
  return frame(fmt, lang, el.name[lang], el.when[lang], body, t.foot(longDate(latest.meta.run_date, lang)));
}

const APPROVAL_T = {
  fr: { a: 'Approuvent', d: 'Désapprouvent', net: 'Solde', foot: (n: number, d: string) => `Moyenne Vote-Scope de ${n} sondages sur 60 jours · ${d}` },
  en: { a: 'Approve', d: 'Disapprove', net: 'Net', foot: (n: number, d: string) => `Vote-Scope average of ${n} polls over 60 days · ${d}` },
  es: { a: 'Aprueban', d: 'Desaprueban', net: 'Neto', foot: (n: number, d: string) => `Media Vote-Scope de ${n} encuestas en 60 días · ${d}` },
} as const;

/** Popularité présidentielle : les deux chiffres du jour et la courbe depuis l'investiture. */
function approvalCard(fmt: Format, { key, lang, latest }: { key: string; lang: Lang; latest: any }): Node {
  const t = APPROVAL_T[lang];
  const el = SHARE_ELECTIONS[key];
  const c = latest.current;
  const big = fmt !== 'wide';
  const one = (v: number) => (lang === 'en' ? v.toFixed(1) : v.toFixed(1).replace('.', ','));
  const pc = (v: number) => (lang === 'en' ? `${one(v)}%` : `${one(v)} %`);
  const A = '#2e7d32', D = '#b71c1c';
  const series = latest.series as { approve: number; disapprove: number }[];
  const w = SIZE[fmt].w - (fmt === 'wide' ? 68 : 88);
  const hgt = fmt === 'wide' ? 250 : fmt === 'square' ? 420 : 760;
  const y = (v: number) => Math.round((1 - (v - 30) / 35) * hgt);
  const step = Math.max(1, Math.floor(series.length / 120));
  const pts = series.filter((_, i) => i % step === 0 || i === series.length - 1);
  const dot = (v: number, color: string) => pts.map((s, i) => h('div', { position: 'absolute', left: Math.round((i / (pts.length - 1)) * (w - 6)), top: y((s as any)[v]) - 3, width: 5, height: 5, backgroundColor: color }));
  const fig = (label: string, v: string, color: string) => h('div', { flexDirection: 'column', marginRight: 36 },
    h('div', { fontSize: big ? 22 : 17, fontWeight: 600, color: INK_3 }, label),
    h('div', { fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: big ? 84 : 60, lineHeight: 1, color }, v));
  const netV = `${c.net > 0 ? '+' : c.net < 0 ? '−' : ''}${one(Math.abs(c.net))}`;
  const body = h('div', { flexDirection: 'column', flexGrow: 1, justifyContent: fmt === 'wide' ? 'flex-start' : 'center' },
    h('div', { fontSize: big ? 46 : 32, fontWeight: 700, lineHeight: 1.05, marginBottom: big ? 18 : 8 }, el.question[lang]),
    h('div', { flexDirection: 'row', marginBottom: big ? 22 : 10 }, fig(t.a, pc(c.approve), A), fig(t.d, pc(c.disapprove), D), fig(t.net, netV, INK)),
    h('div', { position: 'relative', width: w, height: hgt, borderTop: `1px solid ${RULE}`, borderBottom: `1px solid ${RULE}` },
      h('div', { position: 'absolute', left: 0, top: y(50), width: w, height: 1, backgroundColor: INK_3 }),
      ...dot('disapprove', D), ...dot('approve', A)));
  return frame(fmt, lang, el.name[lang], '', body, t.foot(latest.meta.n_polls_window, longDate(latest.meta.run_date, lang)));
}

const G27_T = {
  fr: { gov: 'Sortant', limited: 'ne se représente pas', eligible: 'peut se représenter', foot: (d: string) => `Candidatures déclarées au ${d}`, dem: 'D', rep: 'R' },
  en: { gov: 'Incumbent', limited: 'term-limited', eligible: 'eligible', foot: (d: string) => `Declared candidates as of ${d}`, dem: 'D', rep: 'R' },
  es: { gov: 'Titular', limited: 'no puede presentarse', eligible: 'puede presentarse', foot: (d: string) => `Candidaturas declaradas al ${d}`, dem: 'D', rep: 'R' },
} as const;

/** Gouverneurs 2027 : trois États, date, sortant, candidatures déclarées. */
function governors2027Card(fmt: Format, { key, lang, latest }: { key: string; lang: Lang; latest: any }): Node {
  const t = G27_T[lang];
  const el = SHARE_ELECTIONS[key];
  const big = fmt !== 'wide';
  const cols = fmt === 'wide' ? 3 : 1;
  const inner = SIZE[fmt].w - (fmt === 'wide' ? 68 : 88);
  const cellW = Math.floor((inner - cols * 18) / cols);
  const color = (p: string | null) => (p === 'us_dem' ? '#1f77d0' : p === 'us_rep' ? '#c62828' : INK_3);
  const cells = latest.races.map((r: any) => h('div', { flexDirection: 'column', width: cellW, flexShrink: 0, marginRight: 18, marginBottom: big ? 26 : 0 },
    h('div', { fontSize: big ? 34 : 26, fontWeight: 700 }, r.name[lang]),
    h('div', { fontSize: big ? 20 : 15, fontWeight: 600, color: INK_3, marginBottom: 8 }, longDate(r.election_date, lang)),
    h('div', { fontSize: big ? 19 : 14, color: INK_2, borderBottom: `1px solid ${RULE}`, paddingBottom: 6, marginBottom: 6 },
      `${t.gov} : ${r.incumbent.name} (${r.incumbent.status === 'term_limited' ? t.limited : t.eligible})`.replace(' : ', lang === 'fr' ? ' : ' : ': ')),
    ...r.candidates.filter((c: any) => c.status !== 'withdrawn').slice(0, big ? 6 : 5).map((c: any) => h('div', { alignItems: 'center', fontSize: big ? 24 : 17, fontWeight: 600, padding: '2px 0' },
      h('div', { width: 10, height: 10, backgroundColor: color(c.party), marginRight: 8 }), c.name))));
  const body = h('div', { flexDirection: 'column', flexGrow: 1, justifyContent: fmt === 'wide' ? 'flex-start' : 'center' },
    h('div', { fontSize: big ? 50 : 34, fontWeight: 700, lineHeight: 1.05, marginBottom: big ? 24 : 12 }, el.question[lang]),
    h('div', { flexDirection: 'row', flexWrap: 'wrap' }, ...cells));
  return frame(fmt, lang, el.name[lang], '', body, t.foot(longDate(latest.meta.run_date, lang)));
}

// ------------------------------------------------------------------ province espagnole

export interface ProvinceCardInput {
  name: string;
  seats: number;
  rows: { label: string; color: string; seats: number; vote: number; pOne: number; s2023: number; head?: string }[];
  runDate: string;
}

const PROV_T = {
  fr: { title: 'Élections générales en Espagne', when: '29 novembre 2026', seats: (n: number) => `${n} siège${n > 1 ? 's' : ''} au Congrès`, col: ['Parti', 'Voix', 'Sièges', 'Au moins 1', '2023'], head: 'Tête de liste', foot: (d: string) => `Projection du ${d} · règle D’Hondt, seuil de 3 %` },
  en: { title: 'Spanish general election', when: 'November 29, 2026', seats: (n: number) => `${n} seat${n > 1 ? 's' : ''} in Congress`, col: ['Party', 'Vote', 'Seats', 'At least 1', '2023'], head: 'Top of list', foot: (d: string) => `Forecast of ${d} · D’Hondt rule, 3% threshold` },
  es: { title: 'Elecciones generales en España', when: '29 de noviembre de 2026', seats: (n: number) => `${n} escaño${n > 1 ? 's' : ''} en el Congreso`, col: ['Partido', 'Voto', 'Escaños', 'Al menos 1', '2023'], head: 'Cabeza de lista', foot: (d: string) => `Proyección del ${d} · ley D’Hondt, umbral del 3 %` },
} as const;

/** Une circonscription espagnole : qui prend les sièges, et avec quelle assurance. */
export function provinceCard(fmt: Format, lang: Lang, d: ProvinceCardInput): Node {
  const t = PROV_T[lang];
  const big = fmt !== 'wide';
  const dec = (v: number) => (lang === 'en' ? v.toFixed(1) : v.toFixed(1).replace('.', ','));
  const rows = d.rows.slice(0, fmt === 'story' ? 8 : big ? 6 : 4);
  const { w } = SIZE[fmt];
  const inner = w - (fmt === 'wide' ? 68 : 88);
  const nameW = inner - 120 - 110 - 150 - 90;
  const cell = (wd: number, txt: string, st: Record<string, unknown> = {}) => h('div', { width: wd, flexShrink: 0, justifyContent: 'flex-end', ...st }, txt);
  const head = h('div', { alignItems: 'center', borderBottom: `1px solid ${INK}`, paddingBottom: 6, fontSize: 15, fontWeight: 600, color: INK_3 },
    h('div', { width: nameW, flexShrink: 0, paddingLeft: 22 }, t.col[0]), cell(120, t.col[1]), cell(110, t.col[2]), cell(150, t.col[3]), cell(90, t.col[4]));
  const row = (r: ProvinceCardInput['rows'][number]) => h('div', { alignItems: 'center', borderBottom: `1px solid ${RULE}`, padding: fmt === 'story' ? '16px 0' : big ? '11px 0' : '6px 0' },
    h('div', { width: nameW, flexShrink: 0, alignItems: 'center' },
      h('div', { width: 8, height: big ? 44 : 34, backgroundColor: r.color, marginRight: 14, flexShrink: 0 }),
      h('div', { flexDirection: 'column', flexShrink: 1 },
        h('div', { fontSize: big ? 28 : 24, fontWeight: 700, lineHeight: 1.05 }, r.label),
        ...(r.head && big ? [h('div', { fontSize: 17, fontWeight: 600, color: INK_3 }, `${t.head} : ${r.head}`.replace(' : ', lang === 'fr' ? ' : ' : ': '))] : []))),
    cell(120, lang === 'en' ? `${dec(r.vote)}%` : `${dec(r.vote)} %`, { fontSize: big ? 24 : 21, fontWeight: 600, color: INK_2 }),
    cell(110, String(r.seats), { fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: big ? 56 : 44, lineHeight: 1, color: r.seats > 0 ? r.color : INK_3 }),
    cell(150, pct(r.pOne, lang), { fontSize: big ? 26 : 22, fontWeight: 700 }),
    cell(90, String(r.s2023), { fontSize: big ? 22 : 19, fontWeight: 600, color: INK_3 }));
  // Hémicycle simplifié : un carré par siège, dans l'ordre des partis.
  const squares: Node[] = [];
  for (const r of d.rows) for (let i = 0; i < r.seats; i++) squares.push(h('div', { width: big ? 34 : 26, height: big ? 34 : 26, backgroundColor: r.color, marginRight: 6, marginBottom: 6 }));
  const body = h('div', { flexDirection: 'column', flexGrow: 1, justifyContent: fmt === 'wide' ? 'flex-start' : 'center' },
    h('div', { alignItems: 'flex-end', justifyContent: 'space-between', marginBottom: big ? 18 : 8 },
      h('div', { flexDirection: 'column' },
        h('div', { fontSize: big ? 64 : 46, fontWeight: 700, lineHeight: 1 }, d.name),
        h('div', { fontSize: big ? 24 : 19, fontWeight: 600, color: INK_2, marginTop: 4 }, t.seats(d.seats))),
      h('div', { flexWrap: 'wrap', width: big ? 360 : 330, justifyContent: 'flex-end' }, ...squares)),
    head, ...rows.map(row));
  return frame(fmt, lang, t.title, t.when, body, t.foot(longDate(d.runDate, lang)));
}

// ------------------------------------------------------------------ présidentielle française

const FACE = {
  fr: { q: (n: string) => `Qui affrontera ${n} au second tour ?`, qual: (n: string, p: string) => `${n} se qualifie dans ${p} des simulations`, who: 'Candidat', odds: 'Chances du duel', runoff: 'Au second tour', other: 'Un autre duel', foot: (c: number, d: string) => `${c} listes de candidats testées · Projection du ${d}` },
  en: { q: (n: string) => `Who will face ${n} in the runoff?`, qual: (n: string, p: string) => `${n} reaches the runoff in ${p} of simulations`, who: 'Candidate', odds: 'Odds of the matchup', runoff: 'Runoff vote', other: 'Another matchup', foot: (c: number, d: string) => `${c} candidate lineups tested · Forecast of ${d}` },
  es: { q: (n: string) => `¿Quién se enfrentará a ${n} en la segunda vuelta?`, qual: (n: string, p: string) => `${n} pasa a la segunda vuelta en el ${p} de las simulaciones`, who: 'Candidato', odds: 'Probabilidad del duelo', runoff: 'En la segunda vuelta', other: 'Otro duelo', foot: (c: number, d: string) => `${c} combinaciones de candidatos · Proyección del ${d}` },
} as const;

/** Présidentielle : l'adversaire du favori au second tour, toutes listes de candidats réunies. */
export function faceOffCard(fmt: Format, { key, lang, latest }: { key: string; lang: Lang; latest: any }): Node {
  const t = FACE[lang];
  const el = SHARE_ELECTIONS[key];
  const f = faceOff(latest);
  const big = fmt !== 'wide';
  const rows = (f?.rows ?? []).filter((r) => r.p >= 0.01).slice(0, big ? 5 : 4);
  const row = (name: string, color: string, p: number, runoff: number | null) => h('div', { alignItems: 'center', borderBottom: `1px solid ${RULE}`, padding: fmt === 'story' ? '22px 0' : big ? '16px 0' : '9px 0' },
    h('div', { width: 8, height: big ? 40 : 32, backgroundColor: color, marginRight: 14 }),
    h('div', { flexGrow: 1, fontSize: big ? 30 : 26, fontWeight: 700 }, name),
    h('div', { width: 200, justifyContent: 'flex-end', fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: big ? 60 : 50, lineHeight: 1, color }, pct(p, lang)),
    h('div', { width: 190, justifyContent: 'flex-end', fontSize: big ? 26 : 22, fontWeight: 600, color: INK_3 },
      runoff == null ? '—' : lang === 'en' ? `${Math.round(runoff)}%` : `${Math.round(runoff)} %`));
  const head = h('div', { alignItems: 'center', borderBottom: `1px solid ${INK}`, paddingBottom: 6, fontSize: 15, fontWeight: 600, color: INK_3 },
    h('div', { flexGrow: 1, marginLeft: 22 }, t.who),
    h('div', { width: 200, justifyContent: 'flex-end' }, t.odds),
    h('div', { width: 190, justifyContent: 'flex-end' }, t.runoff));
  const fav = f?.favourite.name ?? '';
  const body = h('div', { flexDirection: 'column', flexGrow: 1, justifyContent: fmt === 'wide' ? 'flex-start' : 'center', paddingTop: big ? 10 : 18 },
    h('div', { fontSize: big ? 52 : 40, fontWeight: 700, lineHeight: 1.05 }, f ? t.q(fav) : el.question[lang]),
    h('div', { fontSize: big ? 24 : 20, fontWeight: 600, color: INK_2, marginTop: 8, marginBottom: big ? 30 : 14 }, f ? t.qual(fav, pct(f.favourite.p, lang)) : ''),
    head, ...rows.map((r) => row(r.name, r.color, r.p, r.runoff)),
    ...(f && f.other >= 0.02 ? [row(t.other, VIDE, f.other, null)] : []));
  const foot = f ? t.foot(f.nCastings, longDate(latest.meta.run_date, lang)) : `${T[lang].asOf} ${longDate(latest.meta.run_date, lang)}`;
  return frame(fmt, lang, el.name[lang], el.when[lang], body, foot);
}

// ------------------------------------------------------------------ candidat (présidentielle française)

export interface CandidateCardInput {
  name: string;
  party: string;          // « Droite (NE) »
  status: string;         // « Candidature déclarée »
  color: string;
  bestMean: number | null;
  nScenarios: number;
  pTop2: number | null;
  duels: { opponent: string; own: number; opp: number }[];
  runDate: string;
}

const CAND_T = {
  fr: { title: 'Présidentielle française 2027', when: '18 avril 2027', first: 'Premier tour, meilleure hypothèse', range: (n: number) => n === 0 ? 'Aucune hypothèse actuellement modélisée' : n > 1 ? `Testé dans ${n} hypothèses de candidatures` : 'Testé dans une hypothèse de candidatures', top2: 'Chances d’accéder au second tour', duels: 'Duels de second tour', vs: 'contre', none: 'Aucune estimation de second tour disponible', foot: (d: string) => `Projection du ${d}` },
  en: { title: '2027 French presidential election', when: 'April 18, 2027', first: 'First round, best lineup', range: (n: number) => n === 0 ? 'No currently modelled lineup' : n > 1 ? `Tested in ${n} candidate lineups` : 'Tested in one candidate lineup', top2: 'Chance of making the runoff', duels: 'Runoff matchups', vs: 'vs', none: 'No runoff estimate available', foot: (d: string) => `Forecast of ${d}` },
  es: { title: 'Presidencial francesa 2027', when: '18 de abril de 2027', first: 'Primera vuelta, mejor hipótesis', range: (n: number) => n === 0 ? 'Ninguna combinación modelizada actualmente' : n > 1 ? `Probado en ${n} combinaciones de candidatos` : 'Probado en una combinación de candidatos', top2: 'Probabilidad de pasar a la segunda vuelta', duels: 'Duelos de segunda vuelta', vs: 'contra', none: 'No hay estimación de segunda vuelta disponible', foot: (d: string) => `Proyección del ${d}` },
} as const;

/** Fiche d'un candidat : son niveau, ses chances de second tour, ses duels. */
export function candidateCard(fmt: Format, lang: Lang, d: CandidateCardInput): Node {
  const t = CAND_T[lang];
  const big = fmt !== 'wide';
  const dec = (v: number) => (lang === 'en' ? v.toFixed(1) : v.toFixed(1).replace('.', ','));
  const p = (v: number) => (lang === 'en' ? `${dec(v)}%` : `${dec(v)} %`);
  const stat = (label: string, value: string, sub?: string) => h('div', { flexDirection: 'column', flexGrow: 1, flexBasis: 0, marginRight: 24 },
    h('div', { fontSize: big ? 22 : 17, fontWeight: 600, color: INK_3 }, label),
    h('div', { fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: big ? 110 : 78, lineHeight: 1, color: d.color }, value),
    ...(sub ? [h('div', { fontSize: big ? 20 : 16, fontWeight: 600, color: INK_2 }, sub)] : []));
  const duels = d.duels.slice(0, big ? 4 : 3);
  const duelRow = (x: { opponent: string; own: number; opp: number }) => {
    const share = (x.own / (x.own + x.opp || 100)) * 100;
    const H = big ? 24 : 20;
    const W = big ? 400 : 500;
    return h('div', { alignItems: 'center', padding: big ? '14px 0' : '5px 0', borderBottom: `1px solid ${RULE}` },
      h('div', { width: big ? 430 : 470, flexShrink: 0, fontSize: big ? 26 : 21, fontWeight: 700 }, `${t.vs} ${x.opponent}`),
      h('div', { width: W, flexShrink: 0, height: H, backgroundColor: PAPER_2 },
        h('div', { width: Math.round((share / 100) * W), height: H, backgroundColor: x.own >= x.opp ? d.color : tint(d.color, 0.45) })),
      h('div', { width: 150, flexShrink: 0, justifyContent: 'flex-end', fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: big ? 40 : 32, lineHeight: 1 }, `${Math.round(x.own)}–${Math.round(x.opp)}`));
  };
  const body = h('div', { flexDirection: 'column', flexGrow: 1, justifyContent: fmt === 'wide' ? 'flex-start' : 'center' },
    h('div', { alignItems: 'center', marginBottom: big ? 8 : 2 },
      h('div', { width: 12, height: big ? 74 : 54, backgroundColor: d.color, marginRight: 16 }),
      h('div', { flexDirection: 'column' },
        h('div', { fontSize: big ? 66 : 48, fontWeight: 700, lineHeight: 1 }, d.name),
        h('div', { fontSize: big ? 24 : 19, fontWeight: 600, color: INK_3, marginTop: 4 }, `${d.party} · ${d.status}`))),
    h('div', { marginTop: big ? 30 : 14, marginBottom: big ? 30 : 12 },
      stat(t.first, d.bestMean == null ? '—' : p(d.bestMean), t.range(d.nScenarios)),
      stat(t.top2, d.pTop2 == null ? '—' : pct(d.pTop2, lang))),
    h('div', { fontSize: big ? 20 : 15, fontWeight: 600, color: INK_3, borderBottom: `1px solid ${INK}`, paddingBottom: 6 }, t.duels),
    ...(duels.length ? duels.map(duelRow) : [h('div', { fontSize: big ? 24 : 19, color: INK_2, paddingTop: 10 }, t.none)]));
  return frame(fmt, lang, t.title, t.when, body, t.foot(longDate(d.runDate, lang)));
}

// ------------------------------------------------------------------ graphique des sondages

export function chartCard(fmt: Format, { key, lang, latest }: { key: string; lang: Lang; latest: any }): Node {
  const t = T[lang];
  const el = SHARE_ELECTIONS[key];
  const { w, h: H } = SIZE[fmt];
  const pad = fmt === 'wide' ? 34 : 44;
  const inner = w - pad * 2;
  // R.-U. : la date du sondage est la fin du terrain.
  const polls: any[] = (latest.polls_history ?? [])
    .map((p: any) => (p.date ? p : { ...p, date: String(p.field_end ?? '').slice(0, 10) }))
    .filter((p: any) => p.date)
    .sort((a: any, b: any) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const parties = [...latest.parties].filter((p: any) => !/_oth$/.test(p.party)).sort((a: any, b: any) => (b.vote_mean ?? 0) - (a.vote_mean ?? 0)).slice(0, 4);
  const last = polls.length ? polls[polls.length - 1].date : latest.meta.run_date;
  const t1 = Date.parse(`${last}T12:00:00Z`);
  // Un an au plus ; moins quand l'historique est plus court (R.-U. : depuis juin).
  const first = polls.length ? Date.parse(`${polls[0].date}T12:00:00Z`) - 14 * 86400000 : t1 - 365 * 86400000;
  const t0 = Math.max(t1 - 365 * 86400000, first);
  const recent = polls.filter((p) => Date.parse(`${p.date}T12:00:00Z`) >= t0);
  const values = recent.flatMap((p) => parties.map((q: any) => p[q.party]).filter((v: any) => typeof v === 'number'));
  const vmax = Math.min(100, Math.ceil(((values.length ? Math.max(...values) : 50) + 4) / 10) * 10);
  const vmin = Math.max(0, Math.floor(((values.length ? Math.min(...values) : 0) - 4) / 10) * 10);
  const cw = inner - 150;
  const ch = H - pad * 2 - 60 - 70 - (fmt === 'wide' ? 70 : 110);
  const X = (d: string) => ((Date.parse(`${d}T12:00:00Z`) - t0) / (t1 - t0)) * cw;
  const Y = (v: number) => ch - ((v - vmin) / (vmax - vmin)) * ch;
  // Moyenne mobile pondérée sur 30 jours, un point par semaine.
  const lines = parties.map((q: any) => {
    const pts: string[] = [];
    for (let d = t0; d <= t1; d += 7 * 86400000) {
      let s = 0; let wsum = 0;
      for (const p of recent) {
        const dt = Math.abs(Date.parse(`${p.date}T12:00:00Z`) - d) / 86400000;
        if (dt > 30 || typeof p[q.party] !== 'number') continue;
        // Poids égaux : la courbe décrit les sondages publiés, pas la pondération
        // du modèle (qui met les vieux sondages à zéro).
        const wt = 1 - dt / 31;
        s += p[q.party] * wt; wsum += wt;
      }
      if (wsum > 0) pts.push(`${((d - t0) / (t1 - t0) * cw).toFixed(1)},${Y(s / wsum).toFixed(1)}`);
    }
    const end = pts.length ? Number(pts[pts.length - 1].split(',')[1]) : Y(q.vote_mean ?? 0);
    const endValue = vmin + ((ch - end) / ch) * (vmax - vmin);
    return { q, pts, endValue };
  });
  const grid: string[] = [];
  for (let v = vmin; v <= vmax; v += 10) grid.push(`<line x1="0" y1="${Y(v)}" x2="${cw}" y2="${Y(v)}" stroke="#e3e3e3" stroke-width="1"/>`);
  const dots = recent.flatMap((p) => parties.map((q: any) => typeof p[q.party] === 'number'
    ? `<circle cx="${X(p.date).toFixed(1)}" cy="${Y(p[q.party]).toFixed(1)}" r="2.2" fill="${q.color}" fill-opacity=".28"/>` : ''));
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cw} ${ch}">${grid.join('')}${dots.join('')}${lines.map((l) => `<polyline points="${l.pts.join(' ')}" fill="none" stroke="${l.q.color}" stroke-width="3.2" stroke-linejoin="round"/>`).join('')}</svg>`;
  const axis = [];
  for (let v = vmin; v <= vmax; v += 10) axis.push(h('div', { position: 'absolute', left: 0, top: Y(v) - 9, fontSize: 14, fontWeight: 600, color: INK_3 }, lang === 'en' ? `${v}%` : `${v} %`));
  // Étiquettes au bout des courbes, écartées d'au moins 34 px quand deux finissent ensemble.
  const tops = new Map<any, number>();
  let floor = -Infinity;
  for (const l of [...lines].sort((a, b) => Y(a.endValue) - Y(b.endValue))) {
    floor = Math.max(Y(l.endValue) - 14, floor + 34);
    tops.set(l, floor);
  }
  const labels = lines.map((l) => {
    // L'étiquette dit la valeur où la courbe s'arrête, pas un autre chiffre.
    const v = l.endValue;
    return h('div', { position: 'absolute', left: cw + 10, top: tops.get(l), alignItems: 'baseline', color: l.q.color },
      h('div', { fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: 30 }, `${Math.round(v)}`),
      h('div', { fontSize: 14, fontWeight: 700, marginLeft: 6 }, SHORT[l.q.party]?.[lang] ?? partyLabel(l.q, lang)));
  });
  const months = [];
  // Un repère au premier du mois, tous les 2 ou 3 mois sur un an, chaque mois sur moins.
  const span = (t1 - t0) / (30.4 * 86400000);
  const step = span > 7 ? (fmt === 'wide' ? 2 : 3) : span > 4 && fmt !== 'wide' ? 2 : 1;
  const m0 = new Date(t0);
  for (let d = new Date(Date.UTC(m0.getUTCFullYear(), m0.getUTCMonth() + 1, 1)); d.getTime() <= t1; d = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + step, 1))) {
    months.push(h('div', { position: 'absolute', left: X(d.toISOString().slice(0, 10)) - 20, top: ch + 6, width: 60, fontSize: 14, fontWeight: 600, color: INK_3 },
      d.toLocaleDateString(lang === 'en' ? 'en-US' : lang === 'es' ? 'es-ES' : 'fr-CA', { month: 'short', year: '2-digit', timeZone: 'UTC' })));
  }
  const body = h('div', { flexDirection: 'column', flexGrow: 1 },
    h('div', { fontSize: fmt === 'wide' ? 34 : 42, fontWeight: 700, lineHeight: 1.05 }, t.avg),
    h('div', { position: 'relative', width: inner, height: ch + 30, marginTop: 18 },
      h('div', { position: 'absolute', left: 40, top: 0, width: cw, height: ch }, img(svgUri(svg), cw, ch)),
      ...axis, ...labels.map((n) => ({ ...n, props: { ...n.props, style: { ...(n.props.style as object), left: cw + 50 } } })),
      ...months.map((n) => ({ ...n, props: { ...n.props, style: { ...(n.props.style as object), left: ((n.props.style as any).left as number) + 40 } } }))));
  const foot = `${t.polls(nf(recent.length, lang))} · ${t.asOf} ${longDate(latest.meta.run_date, lang)}`;
  return frame(fmt, lang, el.name[lang], el.when[lang], body, foot);
}

// ------------------------------------------------------------------ scénario du lecteur (« fais ta carte »)


const SCEN = {
  fr: { title: 'Mon scénario', everywhere: 'partout', flip: 'Bascule par rapport à la projection', base: 'Curseurs du simulateur Vote-Scope', clear: 'Avance nette', thin: 'Avance mince', toss: 'Serré' },
  en: { title: 'My scenario', everywhere: 'nationwide', flip: 'Flips from the forecast', base: 'Vote-Scope simulator sliders', clear: 'Clear lead', thin: 'Narrow lead', toss: 'Toss-up' },
  es: { title: 'Mi escenario', everywhere: 'en todo el país', flip: 'Cambia respecto a la proyección', base: 'Controles del simulador de Vote-Scope', clear: 'Ventaja clara', thin: 'Ventaja estrecha', toss: 'Reñido' },
};

/** Une ligne lisible : « Libéral −3,0 · Conservateur +2,0 partout ; Québec : Bloc +4,0 ». */
function scenarioLine(doc: SimDoc, sim: string, lang: Lang): string {
  const [nat, reg] = decodeState(sim, doc);
  const lbl = new Map(doc.parties.map((p) => [p.code, simPartyLabel(p, lang)]));
  const num = (v: number) => `${v > 0 ? '+' : '−'}${Math.abs(v).toFixed(1).replace('.', lang === 'en' ? '.' : ',')}`;
  const part = (d: Record<string, number>) => Object.entries(d).filter(([, v]) => Math.abs(v) > 0.05).map(([k, v]) => `${lbl.get(k) ?? k} ${num(v)}`).join(' · ');
  const out: string[] = [];
  if (part(nat)) out.push(`${part(nat)} ${SCEN[lang].everywhere}`);
  for (const [rid, d] of Object.entries(reg)) {
    const r = doc.regions.find((x) => x.id === rid);
    if (part(d)) out.push(`${r ? regionLabel(r, lang) : rid} : ${part(d)}`.replace(' : ', lang === 'fr' ? ' : ' : ': '));
  }
  return out.join(' ; ');
}

export interface ScenarioDataRow {
  label: string;
  color: string;
  value: string;
  detail?: string;
}

interface ScenarioChamber {
  total: number;
  majority: number;
  seats: { color: string; count: number }[];
}

export interface ScenarioDataCardInput {
  title: string;
  label: string;
  when?: string;
  note: string;
  groups: { heading?: string; rows: ScenarioDataRow[] }[];
  highlights?: string[];
  chamber?: ScenarioChamber;
}

function scenarioSeatBar(lang: Lang, width: number, chamber: ScenarioChamber): Node {
  const marker = (chamber.majority / chamber.total) * width;
  return h('div', { flexDirection: 'column', width, marginBottom: 14 },
    h('div', { position: 'relative', width, height: 23, backgroundColor: PAPER_2 },
      ...chamber.seats.filter((p) => p.count > 0).map((p) => h('div', {
        width: width * p.count / chamber.total, height: 23, backgroundColor: p.color,
      })),
      h('div', { position: 'absolute', left: marker - 1, top: -4, width: 2, height: 31, backgroundColor: INK })),
    h('div', { justifyContent: 'flex-end', marginTop: 7, fontSize: 16, fontWeight: 600, color: INK_3 },
      T[lang].majority(chamber.majority)));
}

export function scenarioDataCard(fmt: Format, lang: Lang, data: ScenarioDataCardInput): Node {
  const wide = fmt === 'wide';
  const story = fmt === 'story';
  const inner = SIZE[fmt].w - (wide ? 68 : 88);
  const groups = data.groups.flatMap((group) => {
    if (data.groups.length !== 1 || group.rows.length <= 8 || story) return [group];
    const split = Math.ceil(group.rows.length / 2);
    return [{ ...group, rows: group.rows.slice(0, split) }, { ...group, rows: group.rows.slice(split) }];
  });
  const stacked = story || groups.length === 1;
  const col = stacked ? inner : (inner - 24) / 2;
  const rowHeight = wide ? Math.min(36, Math.floor(340 / Math.max(1, ...groups.map((g) => g.rows.length)))) : story ? 67 : 57;
  const table = (group: ScenarioDataCardInput['groups'][number]) => h('div', { flexDirection: 'column', width: col, marginBottom: story ? 32 : 0 },
    ...(group.heading ? [h('div', { fontSize: wide ? 18 : 25, color: INK_3, fontWeight: 700, marginBottom: 6 }, group.heading)] : []),
    ...group.rows.map((row) => h('div', { height: rowHeight, alignItems: 'center', borderBottom: `1px solid ${RULE}` },
      h('div', { width: 7, height: wide ? 20 : 30, flexShrink: 0, backgroundColor: row.color, marginRight: 11 }),
      h('div', { flexGrow: 1, fontSize: wide ? 20 : 30, fontWeight: 700, lineHeight: 1.04 }, row.label),
      ...(row.detail ? [h('div', { flexShrink: 0, marginLeft: 10, color: INK_3, fontSize: wide ? 17 : 24 }, row.detail)] : []),
      h('div', { flexShrink: 0, marginLeft: 13, fontSize: wide ? 28 : 40, fontWeight: 700, fontFamily: 'Barlow Condensed' }, row.value))));
  const body = h('div', { flexGrow: 1, flexDirection: 'column', justifyContent: wide ? 'flex-start' : 'center' },
    h('div', { fontSize: wide ? 21 : 33, fontWeight: 700, marginBottom: 14 }, data.label),
    ...(data.chamber ? [scenarioSeatBar(lang, inner, data.chamber)] : []),
    ...((data.highlights?.length ?? 0) > 0 ? [h('div', { flexDirection: story ? 'column' : 'row', flexWrap: 'wrap', gap: wide ? 8 : 12, marginBottom: 12 },
      ...data.highlights!.map((text) => h('div', { backgroundColor: PAPER_2, padding: wide ? '5px 9px' : '8px 12px', fontSize: wide ? 16 : 23, fontWeight: 600 }, text)))] : []),
    h('div', { flexDirection: stacked ? 'column' : 'row', justifyContent: 'space-between' }, ...groups.map(table)));
  return frame(fmt, lang, data.title, data.when ?? '', body, data.note);
}

export function scenarioCard(fmt: Format, { key, lang, doc, geo, sim }: { key: string; lang: Lang; doc: SimDoc; geo?: GeoDoc; sim: string }): Node {
  const el = SHARE_ELECTIONS[key];
  const s = SCEN[lang];
  const { w, h: H } = SIZE[fmt];
  const pad = fmt === 'wide' ? 34 : 44;
  const inner = w - pad * 2;
  const [nat, reg] = decodeState(sim, doc);
  const seats = simulate(doc, nat, reg);
  const leading = doc.parties.filter((p) => seats[p.code] > 0).sort((a, b) => seats[b.code] - seats[a.code]);
  const chamber = {
    total: doc.meta.total_seats,
    majority: doc.meta.majority_threshold,
    seats: leading.map((p) => ({ color: p.color, count: seats[p.code] })),
  };
  const label = { fr: 'Sièges estimés', en: 'Estimated seats', es: 'Escaños estimados' }[lang];
  const number = (n: number) => nf(n, lang).replace(/[  ]/g, ' ');
  const line = scenarioLine(doc, sim, lang);
  if (!geo) return scenarioDataCard(fmt, lang, {
    title: el.name[lang], label: s.title, when: el.when[lang], note: s.base, chamber,
    highlights: line ? [line] : [],
    groups: [{ heading: label, rows: leading.map((p) => ({ label: simPartyLabel(p, lang), color: p.color, value: number(seats[p.code]) })) }],
  });
  const states = simulateRidings(doc, nat, reg, lang);
  const color: Record<string, string> = Object.fromEntries(doc.parties.map((p) => [p.code, p.color]));
  const byId = new Map(states.map((r) => [String(r.id).padStart(5, '0'), r]));
  // Pas de probabilité dans un scénario : la nuance dit l'écart (≥ 8 pts net, ≥ 3 mince, sinon serré).
  const tier = (m: number) => (m >= 8 ? 1 : m >= 3 ? 0.7 : 0.5);
  const fill = (id: string) => { const r = byId.get(id); return r ? fillFor(color[r.winner], tier(r.margin)) : VIDE; };
  const changed = (id: string) => !!byId.get(id)?.changed;
  const top = h('div', { flexDirection: 'column' },
    h('div', { fontSize: 16, fontWeight: 700, color: INK_3 }, label),
    h('div', { justifyContent: 'space-between', marginBottom: 9 }, ...leading.slice(0, 4).map((p) =>
      h('div', { alignItems: 'baseline', gap: 8, color: p.color },
        h('div', { fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: fmt === 'wide' ? 38 : 46 }, number(seats[p.code])),
        h('div', { fontWeight: 700, fontSize: fmt === 'wide' ? 19 : 23 }, simPartyLabel(p, lang))))),
    scenarioSeatBar(lang, inner, chamber));
  const [, , GW, GH] = geo.viewBox;
  const boxH = H - pad * 2 - 60 - (fmt !== 'wide' ? 172 : 144) - 100;
  const k = Math.min(inner / GW, boxH / GH);
  const mw = Math.round(GW * k);
  const mh = Math.round(GH * k);
  const titres = geo.panels.filter((p: any) => !p.main).map((p: any) => h('div', {
    position: 'absolute', left: p.x * k + 3, top: p.y * k + 2, padding: '1px 4px', backgroundColor: 'rgba(255,255,255,.88)',
    fontSize: fmt === 'wide' ? 12 : 14, fontWeight: 700, color: INK,
  }, lang === 'en' ? p.title_en : lang === 'es' ? p.title_es : p.title_fr));
  // La légende du scénario parle d'écart, pas de probabilité.
  const legendTop = h('div', { flexDirection: 'column' },
    top,
    h('div', { fontSize: 15, fontWeight: 600, color: INK_3 },
      legend(lang, leading.slice(0, 2).map((p) => p.color), s.flip, false, [s.clear, s.thin, s.toss])),
    ...(line ? [h('div', { marginTop: 6, fontSize: 16, fontWeight: 700, color: INK_2 }, line)] : []));
  const body = h('div', { flexDirection: 'column', flexGrow: 1 },
    legendTop,
    h('div', { flexGrow: 1, justifyContent: 'center', alignItems: fmt === 'story' ? 'flex-start' : 'center', marginTop: 10 },
      fmt === 'story'
        ? storyMap(geo, fill, changed, inner, H - pad * 2 - 60 - 172 - 120, lang)
        : h('div', { position: 'relative', width: mw, height: mh },
          img(svgUri(mapSvg(geo, fill, changed)), mw, mh, { position: 'absolute', left: 0, top: 0 }),
          ...titres)));
  return frame(fmt, lang, `${el.name[lang]} — ${s.title}`, el.when[lang], body, s.base);
}

// ------------------------------------------------------------------ barres d'intentions de vote

/** Barres d'intentions de vote, même grammaire que les pages : pastille, barre, chiffre.
 *  Peu de partis : lignes plus hautes, pour remplir le format sans laisser de blanc. */
function voteRows(fmt: Format, lang: Lang, parties: { label: string; color: string; v: number }[], digits: 0 | 1 | 'auto', cap: [number, number, number]): { rows: Node[]; roomy: boolean } {
  const { w } = SIZE[fmt];
  const pad = fmt === 'wide' ? 34 : 44;
  const inner = w - pad * 2;
  const big = fmt !== 'wide';
  const story = fmt === 'story';
  const max = Math.max(1, ...parties.map((p) => p.v));
  const loc = lang === 'en' ? 'en-US' : lang === 'es' ? 'es-ES' : 'fr-CA';
  const pctTxt = (v: number) => {
    // 'auto' : chaque chiffre tel que publié (35 %, 1,5 %).
    const n = digits === 'auto'
      ? v.toLocaleString(loc, { maximumFractionDigits: 1 })
      : v.toLocaleString(loc, { minimumFractionDigits: digits, maximumFractionDigits: digits });
    // Espace simple : l'espace fine insécable manque à Barlow.
    return lang === 'en' ? `${n}%` : `${n.replace(/[\u202f\u00a0]/g, ' ')} %`;
  };
  const n = Math.min(parties.length, story ? cap[2] : big ? cap[1] : cap[0]);
  // Taille des lignes selon leur nombre : peu de partis, plus grand ; beaucoup, plus serré.
  const roomy = big && n <= 4;
  const airy = !big && n <= 3;
  const tight = big ? n > 7 : n > 6;
  const decimals = digits === 1 || (digits === 'auto' && parties.some((p) => !Number.isInteger(p.v)));
  const labelW = big ? 320 : 250;
  const valW = big ? (decimals ? 230 : 190) : (decimals ? 170 : 130);
  const barW = inner - labelW - valW - 20;
  const barH = story ? (roomy ? 44 : tight ? 24 : 32) : roomy ? 34 : big ? (tight ? 18 : 24) : airy ? 22 : tight ? 10 : 16;
  const padY = story ? (roomy ? 44 : tight ? 22 : 36) : roomy ? (n <= 3 ? 40 : 28) : big ? (tight ? 8 : 14) : airy ? 16 : tight ? 2 : n > 4 ? 5 : 8;
  const labelF = roomy || (story && !tight) ? 36 : big ? (tight ? 26 : 30) : airy ? 28 : tight ? 19 : 24;
  const swatchH = roomy ? 44 : big ? (tight ? 28 : 34) : airy ? 32 : tight ? 20 : 26;
  const valF = story ? (roomy ? 84 : tight ? 60 : 76) : roomy ? 66 : big ? (tight ? 44 : 54) : airy ? 52 : tight ? 27 : n > 4 ? 36 : 42;
  const rows = parties.slice(0, n).map((p) => h('div', { alignItems: 'center', borderBottom: `1px solid ${RULE}`, padding: `${padY}px 0` },
    h('div', { width: labelW, alignItems: 'center', fontSize: labelF, fontWeight: 700 },
      h('div', { width: 10, height: swatchH, backgroundColor: p.color, marginRight: 14 }), p.label),
    h('div', { width: barW, height: barH, backgroundColor: PAPER_2, marginRight: 20 },
      h('div', { width: Math.max(4, (p.v / max) * barW), height: barH, backgroundColor: p.color })),
    h('div', { width: valW, justifyContent: 'flex-end', fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: valF, lineHeight: 1 }, pctTxt(p.v))));
  return { rows, roomy };
}

// ------------------------------------------------------------------ fiche de circonscription / district

export interface RidingCardInput {
  title: string;
  where: string;
  answer: string;
  parties: { label: string; color: string; v: number }[];
  date: string;      // date de projection (ISO)
  voteDay: string;   // date du scrutin (ISO), peut être vide
  /** Contour du territoire (chemin SVG), à la couleur du favori. */
  shape?: { d: string; vb: string; color: string };
}

/** Image d'une fiche : le nom, où, la réponse en une phrase, les intentions de vote
 *  en barres (même grammaire que la page), la date de projection. Dessinée dans le
 *  navigateur du lecteur : aucune image stockée par fiche. */
export function ridingCard(fmt: Format, lang: Lang, d: RidingCardInput): Node {
  const t = T[lang];
  const big = fmt !== 'wide';
  const story = fmt === 'story';
  const { rows } = voteRows(fmt, lang, d.parties, 1, [4, 5, 6]);
  const head = h('div', { borderBottom: `1px solid ${INK}`, paddingBottom: 6, fontSize: big ? 18 : 15, fontWeight: 600, color: INK_3 },
    ({ fr: 'Intentions de vote projetées', en: 'Projected vote share', es: 'Intención de voto proyectada' } as const)[lang]);
  const shapeSize = story ? 300 : big ? 230 : 150;
  const shape = d.shape
    ? img(svgUri(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${d.shape.vb}"><path d="${d.shape.d}" fill="${d.shape.color}" fill-opacity="0.35" stroke="${d.shape.color}" stroke-width="5" stroke-linejoin="round"/></svg>`), shapeSize, shapeSize, { marginLeft: 24, flexShrink: 0 })
    : null;
  const intro = h('div', { alignItems: 'center', marginBottom: story ? 60 : big ? 40 : 14 },
    h('div', { flexDirection: 'column', flexGrow: 1, flexShrink: 1 },
      h('div', { fontSize: big ? 26 : 19, fontWeight: 600, color: INK_3, marginBottom: 10 }, d.where),
      h('div', { fontSize: story ? 60 : big ? 54 : 32, fontWeight: 700, lineHeight: 1.1 }, d.answer)),
    ...(shape ? [shape] : []));
  const body = h('div', { flexDirection: 'column', flexGrow: 1, justifyContent: big ? 'center' : 'flex-start', paddingTop: big ? 0 : 6 },
    intro, head, ...rows);
  const when = d.voteDay ? longDate(d.voteDay, lang) : '';
  const foot = d.date ? `${t.asOf} ${longDate(d.date, lang)}` : '';
  return frame(fmt, lang, d.title, when, body, foot);
}

// ------------------------------------------------------------------ sondage

export interface PollCardInput {
  title: string;     // « Intentions de vote en Colombie-Britannique »
  firm: string;      // maison de sondage, ou « Moyenne de 15 sondages »
  field: string;     // « Terrain : du 7 au 8 octobre 2026 »
  meta: string;      // « 882 répondants · décidés et ceux qui penchent »
  parties: { label: string; color: string; v: number }[];
  foot: string;      // « Publié le 9 octobre 2026 »
  voteDay?: string;  // date du scrutin (ISO)
  digits?: 0 | 1 | 'auto';
}

/** Image d'un sondage (ou de la moyenne d'un tableau de sondages) : la maison, le
 *  terrain, l'échantillon, puis les intentions de vote en barres, comme sur la page.
 *  Dessinée dans le navigateur au clic : aucune image stockée par sondage. */
export function pollCard(fmt: Format, lang: Lang, d: PollCardInput): Node {
  const big = fmt !== 'wide';
  const story = fmt === 'story';
  const { rows } = voteRows(fmt, lang, d.parties, d.digits ?? 'auto', [10, 10, 12]);
  const intro = h('div', { flexDirection: 'column', marginBottom: story ? 60 : big ? 36 : 12 },
    h('div', { fontSize: story ? 76 : big ? 64 : 40, fontWeight: 700, lineHeight: 1.05 }, d.firm),
    h('div', { fontSize: big ? 30 : 22, fontWeight: 600, color: INK_2, marginTop: big ? 12 : 6 }, d.field),
    ...(d.meta ? [h('div', { fontSize: big ? 24 : 18, fontWeight: 500, color: INK_3, marginTop: big ? 8 : 4 }, d.meta)] : []));
  const head = h('div', { borderBottom: `1px solid ${INK}`, paddingBottom: 6, fontSize: big ? 18 : 15, fontWeight: 600, color: INK_3 },
    ({ fr: 'Intentions de vote', en: 'Voting intention', es: 'Intención de voto' } as const)[lang]);
  const body = h('div', { flexDirection: 'column', flexGrow: 1, justifyContent: big ? 'center' : 'flex-start', paddingTop: big ? 0 : 4 },
    intro, head, ...rows);
  return frame(fmt, lang, d.title, d.voteDay ? longDate(d.voteDay, lang) : '', body, d.foot);
}

// ------------------------------------------------------------------ vote anticipé US

export interface EarlyVoteCardInput {
  title: string;      // « Vote anticipé des élections de mi-mandat »
  heading: string;    // titre du graphique
  rows: { label: string; note: string; a: number; b: number; group: number }[];
  groups: string[];   // intitulés des groupes (gagnés par Trump, par Harris)
  legendA: string;    // « 2024, même date »
  legendB: string;    // « 2026 »
  left: string;       // « plus républicain »
  right: string;      // « plus démocrate »
  ticks: { v: number; label: string }[];
  voteDay: string;    // ISO
  foot: string;
  dem: string;        // couleurs des partis
  rep: string;
}

/** Écart D − R des votants anticipés, 2024 puis 2026 au même stade, un État par
 *  ligne : un anneau pour 2024, un point à la couleur du parti en tête pour 2026,
 *  reliés par un trait. Même lecture que le graphique de la page. */
export function earlyVoteCard(fmt: Format, lang: Lang, d: EarlyVoteCardInput): Node {
  const { w } = SIZE[fmt];
  const pad = fmt === 'wide' ? 34 : 44;
  const inner = w - pad * 2;
  const big = fmt !== 'wide';
  const story = fmt === 'story';
  const vals = d.rows.flatMap((r) => [r.a, r.b]);
  const lo = Math.floor((Math.min(0, ...vals) - 2) / 10) * 10;
  const hi = Math.ceil((Math.max(0, ...vals) + 2) / 10) * 10;
  const labelW = big ? 300 : 270;
  const trackW = inner - labelW - 10;
  const X = (v: number) => ((v - lo) / (hi - lo)) * trackW;
  const rowH = story ? 108 : big ? 52 : 26;
  const dot = story ? 32 : big ? 22 : 14;
  const lab = story ? 38 : big ? 26 : 18;
  const sub = story ? 26 : big ? 18 : 14;
  const track = (children: Node[], height: number) => h('div', { position: 'relative', width: trackW, height }, ...children);
  const zero = (height: number) => h('div', { position: 'absolute', left: X(0), top: 0, width: 1, height, backgroundColor: INK_3 });
  const out: Node[] = [];
  d.groups.forEach((g, gi) => {
    const rows = d.rows.filter((r) => r.group === gi);
    if (!rows.length) return;
    out.push(h('div', { borderBottom: `1px solid ${INK}`, paddingBottom: 4, marginTop: gi ? (big ? 18 : 8) : 0, fontSize: big ? 19 : 14, fontWeight: 600, color: INK_3 }, g));
    for (const r of rows) {
      const [x0, x1] = [X(r.a), X(r.b)].sort((p, q) => p - q);
      const c = r.b >= 0 ? d.dem : d.rep;
      out.push(h('div', { alignItems: 'center', height: rowH, borderBottom: `1px solid ${RULE}` },
        // Grands formats : la marge de 2024 sous le nom, pour les noms longs.
        h('div', { width: labelW, flexDirection: big ? 'column' : 'row', alignItems: big ? 'flex-start' : 'baseline', paddingRight: 10 },
          h('div', { fontSize: lab, fontWeight: 700, lineHeight: 1.1 }, r.label),
          h('div', { fontSize: sub, fontWeight: 500, color: INK_3, marginLeft: big ? 0 : 8, marginTop: big ? 2 : 0 }, r.note)),
        track([
          zero(rowH),
          h('div', { position: 'absolute', left: x0, top: rowH / 2 - 2, width: Math.max(1, x1 - x0), height: 4, backgroundColor: RULE }),
          h('div', { position: 'absolute', left: X(r.a) - dot / 2, top: rowH / 2 - dot / 2, width: dot, height: dot, borderRadius: dot, border: `3px solid ${INK_3}`, backgroundColor: PAPER }),
          h('div', { position: 'absolute', left: X(r.b) - dot / 2, top: rowH / 2 - dot / 2, width: dot, height: dot, borderRadius: dot, backgroundColor: c, border: `2px solid ${PAPER}` }),
        ], rowH)));
    }
  });
  const axis = h('div', { marginTop: 6 },
    h('div', { width: labelW }),
    track(d.ticks.filter((t) => t.v >= lo && t.v <= hi).map((t) =>
      h('div', { position: 'absolute', left: X(t.v) - 40, width: 80, justifyContent: 'center', fontSize: sub, fontWeight: 600, color: INK_3 }, t.label)), sub + 6));
  const sides = h('div', { marginTop: 2 },
    h('div', { width: labelW }),
    h('div', { width: trackW, justifyContent: 'space-between', fontSize: sub, fontWeight: 600, color: INK_2 },
      h('div', {}, d.left), h('div', {}, d.right)));
  const legend = h('div', { alignItems: 'center', marginTop: big ? 14 : 6, marginBottom: big ? 18 : 8, fontSize: sub + 2, fontWeight: 600, color: INK_2 },
    h('div', { width: dot, height: dot, borderRadius: dot, border: `3px solid ${INK_3}`, marginRight: 8 }), h('div', { marginRight: 24 }, d.legendA),
    h('div', { width: dot, height: dot, borderRadius: dot, backgroundColor: d.dem, marginRight: 4 }),
    h('div', { width: dot, height: dot, borderRadius: dot, backgroundColor: d.rep, marginRight: 8 }), h('div', {}, d.legendB));
  const body = h('div', { flexDirection: 'column', flexGrow: 1, justifyContent: big ? 'center' : 'flex-start' },
    h('div', { fontSize: story ? 52 : big ? 40 : 24, fontWeight: 700, lineHeight: 1.1 }, d.heading),
    legend, ...out, axis, sides);
  return frame(fmt, lang, d.title, longDate(d.voteDay, lang), body, d.foot);
}

// ------------------------------------------------------------------ soirée électorale

/**
 * L'état d'une chambre le soir du vote (mi-mandat américaines) : la réponse en
 * une phrase, la jauge de majorité (acquis, en tête, non attribués) et la carte
 * coloriée par appel ou meneur. Les chiffres viennent tous de live.json, déjà
 * réduits par l'îlot (src/islands/usLive.ts) : cette fonction ne calcule rien.
 * Dessinée dans le navigateur du lecteur (render-client), comme le scénario.
 */
export interface LiveChamberCardInput {
  title: string;
  when: string;
  answer: string;
  seats: number;
  majorityLabel: string;
  /** Dans l'ordre de la jauge, démocrates à gauche. */
  parties: { label: string; color: string; secured: number; leading: number }[];
  unassigned: number;
  legend: { secured: string; leading: string; unassigned: string; hatched: string };
  /** Couleur de remplissage par clé de geomap.json ; hachures pour « pas de chiffres lisibles ». */
  fills: Record<string, string>;
  hatched: string[];
  foot: string;
}

export function liveChamberCard(fmt: Format, d: LiveChamberCardInput, geo: GeoDoc | null, lang: Lang): Node {
  const { w, h: H } = SIZE[fmt];
  const pad = fmt === 'wide' ? 34 : 44;
  const inner = w - pad * 2;
  const total = Math.max(d.seats, 1);
  const segs: { n: number; color: string }[] = [];
  const left = d.parties.slice(0, -1);
  const right = d.parties.at(-1);
  for (const p of left) segs.push({ n: p.secured, color: p.color }, { n: p.leading, color: tint(p.color, 0.45) });
  segs.push({ n: d.unassigned, color: VIDE });
  if (right) segs.push({ n: right.leading, color: tint(right.color, 0.45) }, { n: right.secured, color: right.color });
  const big = fmt === 'wide' ? 58 : 72;
  const ends = [d.parties[0], right].filter(Boolean) as LiveChamberCardInput['parties'];
  const head = h('div', { justifyContent: 'space-between', alignItems: 'baseline', width: inner },
    ...ends.map((p, i) => h('div', { alignItems: 'baseline', flexDirection: i === 1 ? 'row-reverse' : 'row' },
      h('div', { fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: big, lineHeight: 1, color: p.color }, String(p.secured + p.leading)),
      h('div', { flexDirection: 'column', margin: i === 1 ? '0 12px 0 0' : '0 0 0 12px', alignItems: i === 1 ? 'flex-end' : 'flex-start' },
        h('div', { fontSize: fmt === 'wide' ? 22 : 26, fontWeight: 700, color: p.color }, p.label),
        h('div', { fontSize: fmt === 'wide' ? 15 : 18, fontWeight: 600, color: INK_3 }, `${p.secured} ${d.legend.secured} · ${p.leading} ${d.legend.leading}`)))));
  const bar = h('div', { position: 'relative', width: inner, height: 30, marginTop: 8, backgroundColor: VIDE },
    ...segs.filter((s) => s.n > 0).map((s) => h('div', { width: (s.n / total) * inner, height: 30, backgroundColor: s.color })),
    h('div', { position: 'absolute', left: inner / 2 - 1, top: -6, width: 2, height: 42, backgroundColor: INK }));
  const under = h('div', { justifyContent: 'space-between', marginTop: 8, fontSize: fmt === 'wide' ? 15 : 18, fontWeight: 600, color: INK_3, width: inner },
    h('div', {}, `${d.unassigned} ${d.legend.unassigned}`),
    h('div', { color: INK_2 }, d.majorityLabel));
  const answer = h('div', { fontSize: fmt === 'wide' ? 25 : 32, fontWeight: 700, lineHeight: 1.2, marginBottom: 12, color: INK }, d.answer);

  let map: Node | null = null;
  if (geo) {
    const hatched = new Set(d.hatched);
    const fill = (id: string) => d.fills[id] ?? PAPER_2;
    const changed = (id: string) => hatched.has(id);
    const [, , GW, GH] = geo.viewBox;
    const topH = fmt === 'wide' ? 205 : 260;
    const boxH = H - pad * 2 - 60 - topH - 70;
    if (fmt === 'wide') {
      const k = Math.min(inner / GW, boxH / GH);
      const mw = Math.round(GW * k); const mh = Math.round(GH * k);
      map = h('div', { position: 'relative', width: mw, height: mh },
        img(svgUri(mapSvg(geo, fill, changed)), mw, mh, { position: 'absolute', left: 0, top: 0 }),
        ...geo.panels.filter((p: any) => !p.main).map((p: any) => h('div', {
          position: 'absolute', left: p.x * k + 3, top: p.y * k + 2, padding: '1px 4px', backgroundColor: 'rgba(255,255,255,.88)',
          fontSize: 12, fontWeight: 700, color: INK,
        }, lang === 'en' ? p.title_en : lang === 'es' ? p.title_es : p.title_fr)));
    } else {
      map = storyMap(geo, fill, changed, inner, boxH, lang);
    }
  }
  const body = h('div', { flexDirection: 'column', flexGrow: 1 },
    answer, head, bar, under,
    ...(map ? [h('div', { flexGrow: 1, justifyContent: 'center', alignItems: fmt === 'story' ? 'flex-start' : 'center', marginTop: 12 }, map)] : []),
    ...(d.hatched.length ? [h('div', { fontSize: fmt === 'wide' ? 13 : 16, fontWeight: 600, color: INK_3, marginTop: 6 }, d.legend.hatched)] : []));
  return frame(fmt, lang, d.title, d.when, body, d.foot);
}

// ------------------------------------------------------------------ série de partielles

export interface SlateCardInput {
  title: string;      // « Partielles fédérales »
  heading: string;    // « Six sièges votent le 7 décembre »
  rows: { name: string; where: string; fav: string; color: string; p: string }[];
  thFav: string;      // « Favori »
  thP: string;        // « Chances »
  voteDay: string;    // ISO
  foot: string;       // « Projection du 1er novembre 2026 »
}

/** Une ligne par circonscription : nom, province, pastille et nom du favori, chances.
 *  Dessinée dans le navigateur au clic, comme les fiches. */
export function slateCard(fmt: Format, lang: Lang, d: SlateCardInput): Node {
  const big = fmt !== 'wide';
  const story = fmt === 'story';
  const n = d.rows.length;
  const rowPad = story ? 34 : big ? 18 : n > 6 ? 5 : 9;
  const nameF = story ? 42 : big ? 34 : 25;
  const subF = story ? 26 : big ? 21 : 15;
  const valF = story ? 64 : big ? 50 : 34;
  const head = h('div', { borderBottom: `1px solid ${INK}`, paddingBottom: 6, fontSize: big ? 18 : 15, fontWeight: 600, color: INK_3, justifyContent: 'space-between' },
    h('div', {}, ''), h('div', { alignItems: 'center' }, h('div', { width: big ? 300 : 230 }, d.thFav), h('div', { width: big ? 170 : 120, justifyContent: 'flex-end' }, d.thP)));
  const rows = d.rows.map((r) => h('div', { alignItems: 'center', justifyContent: 'space-between', borderBottom: `1px solid ${RULE}`, padding: `${rowPad}px 0` },
    h('div', { flexDirection: big ? 'column' : 'row', alignItems: big ? 'flex-start' : 'baseline', flexShrink: 1, paddingRight: 12 },
      h('div', { fontSize: nameF, fontWeight: 700, lineHeight: 1.1 }, r.name),
      h('div', { fontSize: subF, fontWeight: 500, color: INK_3, marginLeft: big ? 0 : 10, marginTop: big ? 4 : 0 }, r.where)),
    h('div', { alignItems: 'center', flexShrink: 0 },
      h('div', { width: big ? 300 : 230, alignItems: 'center', fontSize: subF + 4, fontWeight: 700 },
        h('div', { width: 10, height: big ? 34 : 24, backgroundColor: r.color, marginRight: 12 }), r.fav),
      h('div', { width: big ? 170 : 120, justifyContent: 'flex-end', fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: valF, lineHeight: 1 }, r.p))));
  const body = h('div', { flexDirection: 'column', flexGrow: 1, justifyContent: big ? 'center' : 'flex-start' },
    h('div', { fontSize: story ? 64 : big ? 52 : 34, fontWeight: 700, lineHeight: 1.08, marginBottom: story ? 50 : big ? 30 : 12 }, d.heading),
    head, ...rows);
  return frame(fmt, lang, d.title, longDate(d.voteDay, lang), body, d.foot);
}

// ------------------------------------------------------------------ mi-mandat : trois chiffres

export interface TrioCardInput {
  title: string;      // « Mi-mandat 2026 : nos trois chiffres »
  rows: { label: string; value: string; line: string }[];
  voteDay: string;    // ISO
  foot: string;       // « Projection finale du 3 novembre 2026 · 200 000 simulations »
  color: string;      // couleur du parti favori
}

/** Une ligne par chambre : nom, probabilité en très grand, phrase d'appui. Fabriquée au build. */
export function trioCard(fmt: Format, lang: Lang, d: TrioCardInput): Node {
  const big = fmt !== 'wide';
  const story = fmt === 'story';
  const labelF = story ? 50 : big ? 40 : 30;
  const lineF = story ? 30 : big ? 24 : 19;
  const valF = story ? 150 : big ? 110 : 96;
  // L'espace insécable manque à Barlow Condensed : espace simple dans les chiffres.
  const rows = d.rows.map((r) => h('div', { alignItems: 'center', justifyContent: 'space-between', borderBottom: `1px solid ${RULE}`, padding: story ? '40px 0' : big ? '22px 0' : '14px 0' },
    h('div', { flexDirection: 'column', flexShrink: 1, paddingRight: 16 },
      h('div', { fontSize: labelF, fontWeight: 700, lineHeight: 1.05 }, r.label),
      h('div', { fontSize: lineF, fontWeight: 500, color: INK_3, marginTop: 4 }, r.line)),
    h('div', { fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: valF, lineHeight: 1, color: d.color, flexShrink: 0 }, r.value.replace(/ /g, ' '))));
  const body = h('div', { flexDirection: 'column', flexGrow: 1, justifyContent: 'center' }, ...rows);
  return frame(fmt, lang, d.title, longDate(d.voteDay, lang), body, d.foot);
}

// ------------------------------------------------------------------ appel Fastest Call

export interface CallCardInput {
  title: string;      // « Fastest Call · Mi-mandat 2026 »
  race: string;       // « Sénat · Géorgie »
  party: string;      // « Démocrates »
  candidate: string | null;
  color: string;
  verdict: string;    // « remporte la course »
  when: string;       // « Appel Vote-Scope à 21 h 14, heure de l'Est »
  foot: string;
}

/** Un appel : la course, le gagnant en grand, l'heure de l'appel. Dessiné dans le navigateur au clic. */
export function callCard(fmt: Format, lang: Lang, d: CallCardInput): Node {
  const big = fmt !== 'wide';
  const story = fmt === 'story';
  const body = h('div', { flexDirection: 'column', flexGrow: 1, justifyContent: 'center' },
    h('div', { fontSize: story ? 46 : big ? 38 : 30, fontWeight: 600, color: INK_3, marginBottom: 10 }, d.race),
    h('div', { alignItems: 'center' },
      h('div', { width: story ? 20 : 14, height: story ? 150 : big ? 120 : 96, backgroundColor: d.color, marginRight: 20 }),
      h('div', { flexDirection: 'column' },
        h('div', { fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: story ? 140 : big ? 110 : 88, lineHeight: 1, color: d.color }, d.candidate ?? d.party),
        h('div', { fontSize: story ? 40 : big ? 32 : 26, fontWeight: 700, marginTop: 6 }, d.candidate ? `${d.party} · ${d.verdict}` : d.verdict))),
    h('div', { fontSize: story ? 32 : big ? 26 : 21, fontWeight: 600, color: INK_2, marginTop: story ? 40 : 22 }, d.when));
  return frame(fmt, lang, d.title, longDate('2026-11-03', lang), body, d.foot);
}

// ------------------------------------------------------------------ budget

export interface BudgetCardInput {
  title: string;      // « Budget fédéral 2026 »
  heading: string;    // la réponse en une phrase, ou le profil (« Familles »)
  rows: { label: string; value: string }[];
  foot: string;       // « Déposé le 5 novembre 2026 »
}

/** La phrase, puis une ligne par chiffre. Noir sur blanc : un budget n'a pas de couleur de parti. */
export function budgetCard(fmt: Format, lang: Lang, d: BudgetCardInput): Node {
  const big = fmt !== 'wide';
  const story = fmt === 'story';
  const rows = d.rows.map((r) => h('div', { alignItems: 'center', justifyContent: 'space-between', borderBottom: `1px solid ${RULE}`, padding: story ? '34px 0' : big ? '20px 0' : '13px 0' },
    h('div', { flexShrink: 1, paddingRight: 20, fontSize: story ? 42 : big ? 34 : 28, fontWeight: 600, lineHeight: 1.12 }, r.label),
    h('div', { flexShrink: 0, fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: story ? 104 : big ? 78 : 60, lineHeight: 1 }, r.value.replace(/\u00a0/g, ' '))));
  const body = h('div', { flexDirection: 'column', flexGrow: 1, justifyContent: big ? 'center' : 'flex-start' },
    h('div', { fontSize: story ? 70 : big ? 54 : 37, fontWeight: 700, lineHeight: 1.1, marginBottom: story ? 52 : big ? 30 : 16 }, d.heading),
    ...rows);
  return frame(fmt, lang, d.title, '', body, d.foot);
}

// ------------------------------------------------------------------ présidentielle française : chances

export interface ChancesCardInput {
  rows: { name: string; color: string; pWin: number; pRunoff: number }[];
  runDate: string;
  /** Chances de gagner du favori, une valeur par semaine, de la plus ancienne à la plus récente. */
  trend?: number[];
}

const CHANCES_T = {
  fr: { title: 'Présidentielle française 2027', when: '18 avril 2027', q: (n: string, p: string) => `${n} gagne dans ${p} cas sur 100`, sub: 'Selon nos simulations à partir des sondages publiés', who: 'Candidat', win: 'Élu, sur 100', runoff: 'Second tour', trend: (n: string) => `Chances de ${n} d’être élu, semaine après semaine depuis octobre 2025`, foot: (d: string) => `Chances du ${d}` },
  en: { title: '2027 French presidential election', when: 'April 18, 2027', q: (n: string, p: string) => `${n} wins in ${p} cases out of 100`, sub: 'According to our simulations from published polls', who: 'Candidate', win: 'Wins, of 100', runoff: 'Runoff', trend: (n: string) => `${n}’s chances of winning, week by week since October 2025`, foot: (d: string) => `Chances as of ${d}` },
  es: { title: 'Presidencial francesa 2027', when: '18 de abril de 2027', q: (n: string, p: string) => `${n} gana en ${p} casos de cada 100`, sub: 'Según nuestras simulaciones a partir de las encuestas publicadas', who: 'Candidato', win: 'Gana, de 100', runoff: 'Segunda vuelta', trend: (n: string) => `Probabilidades de ${n} de ganar, semana a semana desde octubre de 2025`, foot: (d: string) => `Probabilidades del ${d}` },
} as const;

const of100 = (p: number) => { const v = p * 100; return v > 0 && v < 1 ? '<1' : v > 99 ? '>99' : String(Math.round(v)); };

/** Les chances de chaque candidat : élu (grand chiffre), second tour (petit), toutes listes de candidats réunies. */
export function chancesCard(fmt: Format, lang: Lang, d: ChancesCardInput): Node {
  const t = CHANCES_T[lang];
  const big = fmt !== 'wide';
  const story = fmt === 'story';
  const rows = d.rows.filter((r) => r.pWin >= 0.01).slice(0, story ? 6 : big ? 5 : 4);
  const lead = d.rows[0];
  const row = (r: ChancesCardInput['rows'][number]) => h('div', { alignItems: 'center', borderBottom: `1px solid ${RULE}`, padding: story ? '24px 0' : big ? '16px 0' : '8px 0' },
    h('div', { width: 8, height: big ? 44 : 32, backgroundColor: r.color, marginRight: 14 }),
    h('div', { flexGrow: 1, fontSize: big ? 32 : 26, fontWeight: 700 }, r.name),
    h('div', { width: 210, justifyContent: 'flex-end', fontFamily: 'Barlow Condensed', fontWeight: 700, fontSize: big ? 64 : 50, lineHeight: 1, color: r.color }, of100(r.pWin)),
    h('div', { width: 190, justifyContent: 'flex-end', fontSize: big ? 26 : 22, fontWeight: 600, color: INK_3 }, of100(r.pRunoff)));
  const head = h('div', { alignItems: 'center', borderBottom: `1px solid ${INK}`, paddingBottom: 6, fontSize: big ? 18 : 15, fontWeight: 600, color: INK_3 },
    h('div', { flexGrow: 1, marginLeft: 22 }, t.who),
    h('div', { width: 210, justifyContent: 'flex-end' }, t.win),
    h('div', { width: 190, justifyContent: 'flex-end' }, t.runoff));
  // Courbe du favori : barres fines, une par semaine, à la couleur de son bloc.
  const trend = (d.trend ?? []).slice(-60);
  const spark = trend.length > 4 && big
    ? [h('div', { fontSize: story ? 22 : 17, fontWeight: 600, color: INK_3, marginTop: story ? 40 : 20, marginBottom: 8 }, t.trend(lead?.name ?? '')),
       h('div', { alignItems: 'flex-end', height: story ? 150 : 90, borderBottom: `1px solid ${INK_3}` },
        ...trend.map((v) => h('div', { flexGrow: 1, marginRight: 2, height: Math.max(2, Math.round(v * (story ? 150 : 90))), backgroundColor: lead?.color ?? INK })))]
    : [];
  const body = h('div', { flexDirection: 'column', flexGrow: 1, justifyContent: fmt === 'wide' ? 'flex-start' : 'center', paddingTop: big ? 10 : 14 },
    h('div', { fontSize: story ? 64 : big ? 52 : 40, fontWeight: 700, lineHeight: 1.05 }, lead ? t.q(lead.name, of100(lead.pWin)) : t.title),
    h('div', { fontSize: big ? 24 : 20, fontWeight: 600, color: INK_2, marginTop: 8, marginBottom: big ? 28 : 14 }, t.sub),
    head, ...rows.map(row), ...spark);
  return frame(fmt, lang, t.title, t.when, body, t.foot(longDate(d.runDate, lang)));
}
