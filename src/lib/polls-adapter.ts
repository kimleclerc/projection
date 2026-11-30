/**
 * Polls adapter — feeds the unified PollsHub / PollPage components for every
 * jurisdiction that ships a `web_data/<web_key>/polls/` bundle from the engine.
 *
 * Reads (eagerly, at build):
 *   web_data/<web_key>/polls/index.json   { meta, polls[] }  — every poll, topline-level
 *   web_data/<web_key>/polls/firms.json   firm roster (counts, latest field date)
 *   web_data/<web_key>/polls/<poll_id>.json  detail file (ONLY polls with breakdowns)
 *
 * Engine contract (cf. project memory votescope-polls-vertical):
 * - `poll.geography` present  → LOCAL poll → belongs as a ROW inside a district
 *   forecast page (NYT/Upshot model), never its own page.
 * - `poll.geography` absent    → NATIONAL / big-regional poll → eligible for the hub.
 * - `poll.has_detail === true` → a detail file exists (poll has breakdowns) → it
 *   can earn a dedicated rich page. Topline-only polls stay as hub rows (keeps
 *   us out of AdSense thin-content territory).
 *
 * The engine stays exhaustive and dumb (pure JSON export); all page-vs-row
 * routing lives here on the site, in one place, for every jurisdiction.
 */

export type PollTopline = Record<string, number>;

export interface PollToplineScope {
  kind: string;
  value: string;
  includes?: string[];
  excludes?: string[];
}

export interface PollGeography {
  level?: string;
  province?: string;
  region?: string;
  riding_id?: string;
  district?: string;
  seat_name?: string;
  stage?: string;
}

export interface PollRow {
  poll_id: string;
  firm: string;
  firm_name: string;
  release_date: string;
  field_start?: string | null;
  field_end?: string | null;
  display_date?: string | null;
  sample_size?: number | null;
  population?: string | null;
  method?: string | null;
  client?: string | null;
  partisan_poll?: boolean;
  partisan_sponsor_party?: string | null;
  vote_share_basis?: string;
  published_undecided?: number | null;
  published_topline?: PollTopline;
  source_url?: string | null;
  topline: PollTopline;
  /** Candidats nommés (sondages de district NYT) : nom, parti NYT (REP, DEM, IND…), % publié. */
  candidates?: Array<{ name: string; party: string; pct: number }>;
  /** Present when `topline` is a display-only subgroup result, not the
   * jurisdiction-wide topline used by the trend/model. */
  topline_scope?: PollToplineScope | null;
  has_breakdowns: boolean;
  dimensions: string[];
  geography?: PollGeography;
  quarantine?: {
    scope: string;
    review_after?: string;
    reason: string;
  };
  has_detail: boolean;
}

export interface PollsMeta {
  election_cycle: string;
  web_key: string;
  run_date: string;
  n_polls: number;
  n_with_breakdowns: number;
  parties: string[];
  latest_field_end?: string;
}

export interface PollsIndex {
  meta: PollsMeta;
  polls: PollRow[];
}

export interface PollFirm {
  firm: string;
  firm_name: string;
  n_polls?: number;
  latest_field_end?: string;
  poll_ids?: string[];
  profile?: Record<string, unknown>;
  [k: string]: unknown;
}

/** One poll point in the trend series (matches VoteTrendChart's PollSnapshot). */
export interface PollSnapshot {
  date: string;
  firm?: string;
  n?: number;
  weight?: number | null;
  [partyKey: string]: string | number | null | undefined;
}

export interface TrendParty {
  party: string;
  label_en: string;
  label_fr: string;
  color: string;
  vote_mean: number;
  vote_ci_low_95: number;
  vote_ci_high_95: number;
}

export interface TrendBundle {
  pollsHistory: PollSnapshot[];
  trendParties: TrendParty[];
  trendOrder: string[];
}

/** Optional breakdown detail — shape mirrors the engine's per-dimension export. */
export interface PollDetail extends PollRow {
  breakdowns?: Record<
    string,
    Array<{ group: string; sample_size?: number | null; topline: PollTopline }>
  >;
}

// --- eager glob loads (build-time, no runtime fetch) ----------------------

const INDEXES = import.meta.glob<{ default: PollsIndex }>(
  '../../web_data/*/polls/index.json',
  { eager: true },
);
const FIRMS = import.meta.glob<{ default: PollFirm[] | Record<string, PollFirm> }>(
  '../../web_data/*/polls/firms.json',
  { eager: true },
);
const DETAILS = import.meta.glob<{ default: PollDetail }>(
  '../../web_data/*/polls/!(index|firms).json',
  { eager: true },
);
const LATEST = import.meta.glob<{ default: Record<string, unknown> }>(
  '../../web_data/*/latest.json',
  { eager: true },
);

// Archives : la série d'un cycle clos, figée dans src/data/ (la nuit n'y touche
// jamais). Clé publique → dossier d'archive. Le desk courant garde sa clé
// (« quebec » sert qc_2030 depuis le 11 nov. 2026) ; « quebec-2026 » sert les
// sondages du cycle 2026 et la projection de la veille du 5 octobre.
const ARCHIVE_DIRS: Record<string, string> = {
  'quebec-2026': 'qc-2026-eve',
  // Scrutins de l'automne 2026 : C.-B. (24 oct.) et mi-mandats US (3 nov.).
  'british-columbia-2026': 'british-columbia-2026-eve',
  'us-house-2026': 'us-house-2026-eve',
  'us-senate-2026': 'us-senate-2026-eve',
  'us-governor-2026': 'us-governor-2026-eve',
};
const ARCHIVE_INDEXES = import.meta.glob<{ default: PollsIndex }>(
  '../data/*/polls/index.json', { eager: true });
const ARCHIVE_FIRMS = import.meta.glob<{ default: PollFirm[] | Record<string, PollFirm> }>(
  '../data/*/polls/firms.json', { eager: true });
const ARCHIVE_DETAILS = import.meta.glob<{ default: PollDetail }>(
  '../data/*/polls/!(index|firms).json', { eager: true });
const ARCHIVE_LATEST = import.meta.glob<{ default: Record<string, unknown> }>(
  '../data/*/latest.json', { eager: true });

/** Extract `<web_key>` from any `.../web_data/<web_key>/…` path. */
function webKeyFromPath(path: string): string {
  const m = /web_data\/([^/]+)\//.exec(path);
  return m ? m[1] : '';
}

const INDEX_BY_KEY: Record<string, PollsIndex> = {};
for (const [path, mod] of Object.entries(INDEXES)) {
  INDEX_BY_KEY[webKeyFromPath(path)] = mod.default;
}

const FIRMS_BY_KEY: Record<string, PollFirm[]> = {};
for (const [path, mod] of Object.entries(FIRMS)) {
  const raw = mod.default as PollFirm[] | { firms?: PollFirm[] };
  // Engine ships `{ "firms": [...] }`; tolerate a bare array or a keyed map too.
  FIRMS_BY_KEY[webKeyFromPath(path)] = Array.isArray(raw)
    ? raw
    : (raw.firms ?? (Object.values(raw) as PollFirm[]));
}

const LATEST_BY_KEY: Record<string, Record<string, unknown>> = {};
for (const [path, mod] of Object.entries(LATEST)) {
  LATEST_BY_KEY[webKeyFromPath(path)] = mod.default;
}

const DETAIL_BY_KEY: Record<string, Record<string, PollDetail>> = {};
for (const [path, mod] of Object.entries(DETAILS)) {
  const key = webKeyFromPath(path);
  (DETAIL_BY_KEY[key] ??= {})[mod.default.poll_id] = mod.default;
}

for (const [key, dir] of Object.entries(ARCHIVE_DIRS)) {
  const at = (glob: Record<string, any>, file: string) =>
    glob[`../data/${dir}/${file}`]?.default;
  const index = at(ARCHIVE_INDEXES, 'polls/index.json');
  if (!index) continue;
  INDEX_BY_KEY[key] = index;
  const firms = at(ARCHIVE_FIRMS, 'polls/firms.json');
  FIRMS_BY_KEY[key] = Array.isArray(firms) ? firms : (firms?.firms ?? Object.values(firms ?? {}));
  const latest = at(ARCHIVE_LATEST, 'latest.json');
  if (latest) LATEST_BY_KEY[key] = latest;
  for (const [path, mod] of Object.entries(ARCHIVE_DETAILS)) {
    if (path.startsWith(`../data/${dir}/polls/`)) {
      (DETAIL_BY_KEY[key] ??= {})[mod.default.poll_id] = mod.default;
    }
  }
}

// --- public API -----------------------------------------------------------

/** Web keys that actually ship a polls bundle. */
export function getPollsJurisdictions(): string[] {
  return Object.keys(INDEX_BY_KEY).sort();
}

export function getPollsIndex(webKey: string): PollsIndex | undefined {
  return INDEX_BY_KEY[webKey];
}

export function getPollsMeta(webKey: string): PollsMeta | undefined {
  return INDEX_BY_KEY[webKey]?.meta;
}

export function getFirms(webKey: string): PollFirm[] {
  return FIRMS_BY_KEY[webKey] ?? [];
}

/** National / big-regional polls (no geography) — the hub's content. */
export function getNationalPolls(webKey: string): PollRow[] {
  const idx = INDEX_BY_KEY[webKey];
  if (!idx) return [];
  return idx.polls
    .filter((p) => !p.geography)
    .slice()
    .sort(byFieldEndDesc);
}

/** Local / district polls (have geography) — feed district forecast pages. */
export function getLocalPolls(webKey: string): PollRow[] {
  const idx = INDEX_BY_KEY[webKey];
  if (!idx) return [];
  return idx.polls.filter((p) => !!p.geography).slice().sort(byFieldEndDesc);
}

/**
 * What a polls hub should list.
 *
 * Most jurisdictions have a national topline (a generic ballot, a voting
 * intention) plus, sometimes, district polls on top — the hub shows the
 * national ones. But a Senate or Governor cycle has NO national race: every
 * poll is a state poll. Those hubs listed all 294 / 271 of them only because
 * the polls carried no geography; once the engine gives them their seat, the
 * `!p.geography` filter would empty the page. So: national polls when the
 * jurisdiction has any, every poll when it has none.
 */
export function getHubPolls(webKey: string): PollRow[] {
  const national = getNationalPolls(webKey);
  if (national.length > 0) return national;
  const idx = INDEX_BY_KEY[webKey];
  if (!idx) return [];
  return idx.polls.slice().sort(byFieldEndDesc);
}

/** Local polls keyed by district riding_id — for joining into district pages. */
export function getLocalPollsByRiding(webKey: string): Record<string, PollRow[]> {
  const out: Record<string, PollRow[]> = {};
  for (const p of getLocalPolls(webKey)) {
    const rid = p.geography?.riding_id;
    if (!rid) continue;
    (out[depad(rid)] ??= []).push(p);
  }
  return out;
}

/**
 * One spelling for one seat. The engine writes district ids as CSV numbers
 * ("06007" reads back as 6007) but state ids zero-padded ("02000"), so the two
 * families never matched the same key. Both sides go through this.
 */
export function depad(ridingId: string | number): string {
  const text = String(ridingId).trim();
  return /^\d+$/.test(text) ? String(Number(text)) : text;
}

/** Polls that earned a dedicated detail page (breakdowns present, no geography). */
export function getDetailablePolls(webKey: string): PollRow[] {
  return getNationalPolls(webKey).filter((p) => p.has_detail);
}

export function getPollDetail(webKey: string, pollId: string): PollDetail | undefined {
  return DETAIL_BY_KEY[webKey]?.[pollId];
}

/** Catch-all / "Other" buckets — never shown, any jurisdiction. */
const OTH_RE = /_oth$|^(oth|other|autre|others|autres)$/i;

/**
 * Party codes worth displaying for a jurisdiction: drop the `_oth`/Other bucket
 * always, and drop micro-parties the model gives essentially no seats (PPC,
 * etc.) — "never show a party that holds no seat and wins none" (Kim).
 * Ordered by projected seats desc, so legends/charts lead with what matters.
 */
export function getDisplayPartyCodes(webKey: string): string[] {
  const meta = INDEX_BY_KEY[webKey]?.meta;
  const latest = LATEST_BY_KEY[webKey];
  const seats: Record<string, number> = {};
  for (const p of (latest?.parties as Array<Record<string, unknown>>) ?? []) {
    const s = (p.seats_projected ?? p.seats_mean) as number | undefined;
    if (typeof s === 'number') seats[String(p.party)] = s;
  }
  const codes = (meta?.parties ?? Object.keys(seats)).filter((c) => {
    if (OTH_RE.test(c)) return false;
    const s = seats[c];
    return s === undefined || s >= 0.5; // keep if it holds/wins ≥1 seat (or unknown)
  });
  return codes.sort((a, b) => (seats[b] ?? -1) - (seats[a] ?? -1));
}

/** A single poll row from the index, by id. */
export function getPollRow(webKey: string, pollId: string): PollRow | undefined {
  return INDEX_BY_KEY[webKey]?.polls.find((p) => p.poll_id === pollId);
}

/**
 * Trend bundle for the polls chart — reuses the same `parties` (model estimate
 * + 95% CI) and `polls_history` series that the jurisdiction projection page
 * already feeds to VoteTrendChart, so the hub chart matches the projection one.
 */
export function getPollsTrend(webKey: string): TrendBundle | undefined {
  const d = LATEST_BY_KEY[webKey];
  if (!d) return undefined;
  const parties = (d.parties as Array<Record<string, unknown>>) ?? [];
  const trendParties: TrendParty[] = parties.map((p) => ({
    party: String(p.party),
    label_en: String(p.label_en ?? p.party),
    label_fr: String(p.label_fr ?? p.party),
    color: String(p.color ?? '#999'),
    vote_mean: Number(p.vote_mean ?? 0),
    vote_ci_low_95: Number(p.vote_ci_low_95 ?? p.vote_mean ?? 0),
    vote_ci_high_95: Number(p.vote_ci_high_95 ?? p.vote_mean ?? 0),
  }));
  // Same display rule as the legend/bars (no _oth, no micro-parties), ordered
  // by current vote share so the leaders are always charted — the previous
  // JSON-order slice(0, 5) silently dropped Reform (the UK leader) and SNP.
  const display = new Set(getDisplayPartyCodes(webKey));
  const trendOrder = [...trendParties]
    .sort((a, b) => b.vote_mean - a.vote_mean)
    .map((p) => p.party)
    .filter((k) => display.has(k))
    .slice(0, 7);
  const pollsHistory: PollSnapshot[] = (
    (d.polls_history as Array<Record<string, unknown>>) ?? []
  ).map((poll) => ({
    ...(poll as PollSnapshot),
    date: String(poll.date ?? poll.field_end ?? poll.release_date ?? ''),
    n: (poll.n ?? poll.sample_size) as number | undefined,
  }));
  return { pollsHistory, trendParties, trendOrder };
}

function byFieldEndDesc(a: PollRow, b: PollRow): number {
  const da = a.field_end || a.display_date || a.release_date || '';
  const db = b.field_end || b.display_date || b.release_date || '';
  return db.localeCompare(da);
}
