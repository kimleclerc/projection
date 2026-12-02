// Jurisdiction descriptors driving <ProjectionEngine />.
// Extracted from the legacy APP_CONFIG hash in canada.html.

export type Locale = 'en' | 'fr' | 'es';

export interface JurisdictionLocalized {
  fr: string;
  en: string;
  es?: string;
}

/** Phase d'une juridiction dans son cycle électoral. Déclarée ici, lue par
 *  chaque page (hub, fiches) — et non déduite de la présence d'un fichier :
 *  - campaign : projection, candidatures, direct annoncé ;
 *  - night    : soirée électorale en direct ;
 *  - results  : le scrutin est tenu, les fiches ouvrent sur le résultat ;
 *  - between  : nouveau cycle, projection du prochain scrutin sur la base du
 *               dernier, comme l'Ontario et le fédéral.
 *  Absente = pas de phase déclarée (comportement historique des pages). */
export type ElectionPhase = 'campaign' | 'night' | 'results' | 'between';

export interface Jurisdiction {
  /** Internal id, stable. */
  id: string;
  /** Phase déclarée (voir ElectionPhase). */
  phase?: ElectionPhase;
  /** Cycle que web_data/<dataPath>/ doit servir dans cette phase : le build
   *  échoue si les données publiées ne le portent pas (phase et données
   *  basculent ensemble, jamais l'une sans l'autre). */
  expectedCycle?: string;
  /** Path under web_data/, e.g. "federal" → /web_data/federal/latest.json. */
  dataPath: string;
  /** GeoJSON path for the riding map. */
  geoPath: string;
  /** Hero h1, may contain inline <em>. */
  heroTitle: JurisdictionLocalized;
  /** Composition section heading. */
  institution: JurisdictionLocalized;
  /** Source attribution line. */
  source: JurisdictionLocalized;
  /** Subtitle under the map. */
  mapSubtitle: JurisdictionLocalized;
  /** Page title (HTML <title>). */
  pageTitle: JurisdictionLocalized;
  /** Meta description for SEO. */
  metaDescription: JurisdictionLocalized;
  /** Year used as a baseline reference (last election). */
  baselineYear: number;
  /** Total seats in the chamber. */
  seatsTotal: number;
  /** Whether to show the by-elections section. */
  byelections: boolean;
  /** Map default center [lat, lon]. */
  mapCenter: [number, number];
  /** Map default zoom level. */
  mapZoom: number;
  /** GeoJSON property name that matches `latest.json#ridings[].riding_id`.
   *  Defaults to 'FEDNUM' if omitted. */
  idProp?: string;
  /** Party keys in display order (matches party.party in latest.json). */
  parties: string[];
  /** Locale-specific URL slugs for this jurisdiction. */
  slug: { en: string; fr: string };
  /** Locale-specific currentPage key for the nav. */
  currentPage: string;
  /** Optional election day for live countdown islands, ISO date. */
  electionDate?: string;
  /** Countdown copy shown with `electionDate`; required when it is set. */
  countdown?: { title: JurisdictionLocalized; kicker: JurisdictionLocalized };
  /** Partis affichés en carte même à zéro siège projeté (les sondeurs les
   *  suivent à part). Liste explicite : on retire un parti d'une ligne quand
   *  les sondages le laissent tomber. La barre de sièges, elle, n'affiche
   *  jamais un segment vide. */
  showAtZeroSeats?: string[];
}

export const jurisdictions: Record<string, Jurisdiction> = {
  federal: {
    id: 'federal',
    dataPath: 'federal',
    geoPath: 'federal',
    heroTitle: {
      fr: 'Prévision <em>fédérale</em>',
      en: 'Federal <em>Forecast</em>',
      es: 'Pronóstico <em>federal</em>',
    },
    institution: {
      fr: 'Composition actuelle de la Chambre',
      en: 'Current House Composition',
      es: 'Composición actual de la Cámara',
    },
    source: {
      fr: 'Sources : Élections Canada, firmes de sondage publiques',
      en: 'Sources: Elections Canada, public polling firms',
      es: 'Fuentes: Elecciones Canadá, sondeadoras públicas',
    },
    mapSubtitle: {
      fr: "Projection par circonscription basée sur les résultats 2025, les sondages nationaux et les ajustements régionaux.",
      en: 'Riding projection based on 2025 results, national polling and regional adjustments.',
      es: 'Proyección por distrito basada en los resultados de 2025, las encuestas nacionales y los ajustes regionales.',
    },
    pageTitle: {
      fr: 'Sondages Carney–Poilievre : Carney est-il aussi fort qu’on le dit ? — Vote-Scope',
      en: 'Carney Polls: How Strong Is Mark Carney? Canada Federal Forecast — Vote-Scope',
      es: 'Encuestas de Carney: ¿cuánta fuerza tiene Mark Carney? Pronóstico federal — Vote-Scope',
    },
    metaDescription: {
      fr: 'Mark Carney face à Pierre Poilievre : à quel point les libéraux dominent-ils? Agrégation de plus de 240 sondages, 50 000 simulations, projection des 343 sièges circonscription par circonscription. Mise à jour quotidienne.',
      en: 'How strong is Mark Carney against Pierre Poilievre? 240+ polls aggregated, 50,000 simulations, all 343 ridings projected seat by seat. Updated daily with every new poll.',
      es: '¿Qué ventaja tiene Mark Carney frente a Pierre Poilievre? Más de 240 encuestas agregadas, 50.000 simulaciones, los 343 escaños proyectados distrito por distrito. Actualizado a diario.',
    },
    baselineYear: 2025,
    seatsTotal: 343,
    byelections: true,
    mapCenter: [56, -96],
    mapZoom: 4,
    parties: ['lib', 'con', 'bq', 'ndp', 'grn', 'ppc', 'fed_oth'],
    slug: { en: 'federal', fr: 'federal' },
    currentPage: 'canada',
  },

  ontario: {
    id: 'ontario',
    dataPath: 'ontario',
    geoPath: 'ontario',
    heroTitle: {
      fr: 'Prévision <em>ontarienne</em>',
      en: 'Ontario <em>Forecast</em>',
      es: 'Pronóstico <em>de Ontario</em>',
    },
    institution: {
      fr: 'Composition actuelle de l\'Assemblée législative',
      en: 'Current Legislative Assembly Composition',
      es: 'Composición actual de la Asamblea Legislativa',
    },
    source: {
      fr: 'Sources : Élections Ontario, firmes de sondage publiques',
      en: 'Sources: Elections Ontario, public polling firms',
      es: 'Fuentes: Elecciones Ontario, sondeadoras públicas',
    },
    mapSubtitle: {
      fr: 'Projection par circonscription basée sur les résultats 2022, les sondages provinciaux et les ajustements régionaux.',
      en: 'Riding projection based on 2022 results, provincial polling and regional adjustments.',
      es: 'Proyección por distrito basada en los resultados de 2022, las encuestas provinciales y los ajustes regionales.',
    },
    pageTitle: {
      fr: 'Qui va gagner les prochaines élections en Ontario ? — Vote-Scope',
      en: 'Who Will Win the Next Ontario Election? — Vote-Scope',
      es: '¿Quién ganará las próximas elecciones de Ontario? — Vote-Scope',
    },
    metaDescription: {
      fr: 'Qui va gagner les prochaines élections en Ontario? Sondages provinciaux agrégés, projection des 124 circonscriptions de Queen\'s Park, circonscriptions pivots et probabilités de majorité. Mise à jour continue.',
      en: 'Who wins the next Ontario election? Provincial polls aggregated, all 124 Queen\'s Park ridings projected, tipping-point ridings and majority odds. Updated with every new poll.',
      es: '¿Quién gana las próximas elecciones de Ontario? Encuestas provinciales agregadas, 124 distritos proyectados, distritos clave y probabilidades de mayoría. Actualizado continuamente.',
    },
    baselineYear: 2022,
    seatsTotal: 124,
    byelections: false,
    mapCenter: [50, -85],
    mapZoom: 5,
    idProp: 'FEDNUM',
    parties: ['on_pc', 'on_lib', 'on_ndp', 'on_grn', 'on_oth'],
    slug: { en: 'ontario', fr: 'ontario' },
    currentPage: 'canada',
  },

  britishColumbia: {
    id: 'british-columbia',
    // Entre deux élections depuis le 30 novembre 2026 : projection du scrutin
    // du 19 octobre 2030 sur la base des résultats officiels du 24 octobre
    // 2026 (dépouillement final). Les sondages et la projection de la veille
    // de 2026 sont archivés dans src/data/british-columbia-2026-eve/.
    phase: 'between',
    expectedCycle: 'bc_45',
    dataPath: 'british-columbia',
    geoPath: 'british-columbia',
    heroTitle: {
      fr: 'Prévision <em>britanno-colombienne</em>',
      en: 'British Columbia <em>Forecast</em>',
      es: 'Pronóstico <em>de Columbia Británica</em>',
    },
    institution: {
      fr: 'Composition actuelle de l\'Assemblée législative',
      en: 'Current Legislative Assembly Composition',
      es: 'Composición actual de la Asamblea Legislativa',
    },
    source: {
      fr: 'Sources : Elections BC, firmes de sondage publiques',
      en: 'Sources: Elections BC, public polling firms',
      es: 'Fuentes: Elections BC, sondeadoras públicas',
    },
    mapSubtitle: {
      fr: 'Projection par circonscription à partir des résultats officiels du 24 octobre 2026. Aucun sondage n’a encore été publié depuis le scrutin : la projection bougera avec les premiers.',
      en: 'Riding projection built on the official October 24, 2026 results. No poll has been published since the election yet: the projection will move with the first ones.',
      es: 'Proyección por distrito a partir de los resultados oficiales del 24 de octubre de 2026. Aún no se ha publicado ninguna encuesta desde la elección: la proyección se moverá con las primeras.',
    },
    pageTitle: {
      fr: 'Qui va gagner les prochaines élections en Colombie-Britannique ? — Vote-Scope',
      en: 'Who Will Win the Next BC Election? — Vote-Scope',
      es: '¿Quién ganará las próximas elecciones de Columbia Británica? — Vote-Scope',
    },
    metaDescription: {
      fr: 'Qui gagnerait si la Colombie-Britannique votait aujourd’hui ? Projection des 93 circonscriptions sur la base de l’élection du 24 octobre 2026, remportée par les conservateurs, et probabilités de majorité. Prochain scrutin : 19 octobre 2030.',
      en: 'Who would win if British Columbia voted today? All 93 ridings projected from the October 24, 2026 election, won by the Conservatives, with majority odds. Next election: October 19, 2030.',
      es: '¿Quién ganaría si Columbia Británica votara hoy? Proyección de los 93 distritos a partir de la elección del 24 de octubre de 2026, ganada por los conservadores, y probabilidades de mayoría. Próxima elección: 19 de octubre de 2030.',
    },
    baselineYear: 2026,
    seatsTotal: 93,
    byelections: false,
    mapCenter: [54, -125],
    mapZoom: 5,
    idProp: 'riding_id',
    parties: ['bc_con', 'bc_ndp', 'bc_grn', 'bc_onebc', 'bc_centre', 'bc_oth'],
    slug: { en: 'british-columbia', fr: 'colombie-britannique' },
    currentPage: 'canada',
    // Date fixée par la loi électorale : troisième samedi d'octobre de la
    // quatrième année civile suivant la générale précédente.
    electionDate: '2030-10-19',
    countdown: {
      title: { fr: 'La Colombie-Britannique vote le 19 octobre 2030.', en: 'British Columbia votes on October 19, 2030.', es: 'Columbia Británica vota el 19 de octubre de 2030.' },
      kicker: { fr: 'Prochaine élection générale', en: 'Next general election', es: 'Próxima elección general' },
    },
  },

  quebec: {
    id: 'quebec',
    // Entre deux élections depuis le 11 novembre 2026 : projection du scrutin
    // du 7 octobre 2030 sur la base des résultats officiels du 5 octobre 2026.
    // Les pages de 2026 (résultats, bilan, vote par anticipation) sont des
    // archives qui lisent src/data/qc-2026-eve/ et src/data/qc-2026-ridings.json.
    phase: 'between',
    expectedCycle: 'qc_2030',
    dataPath: 'quebec',
    geoPath: 'quebec',
    heroTitle: {
      fr: 'Prévision <em>québécoise</em>',
      en: 'Quebec <em>Forecast</em>',
      es: 'Pronóstico <em>de Quebec</em>',
    },
    institution: {
      fr: "Composition actuelle de l'Assemblée nationale",
      en: 'Current National Assembly Composition',
      es: 'Composición actual de la Asamblea Nacional',
    },
    source: {
      fr: 'Sources : Élections Québec, firmes de sondage publiques',
      en: 'Sources: Élections Québec, public polling firms',
      es: 'Fuentes: Élections Québec, sondeadoras públicas',
    },
    mapSubtitle: {
      fr: 'Projection par circonscription à partir des résultats officiels du 5 octobre 2026 et des sondages publiés depuis.',
      en: 'Riding projection built on the official October 5, 2026 results and the polls published since.',
      es: 'Proyección por distrito a partir de los resultados oficiales del 5 de octubre de 2026 y de las encuestas publicadas desde entonces.',
    },
    pageTitle: {
      fr: 'Qui va gagner les prochaines élections au Québec ? — Vote-Scope',
      en: 'Who Will Win the Next Quebec Election? — Vote-Scope',
      es: '¿Quién ganará las próximas elecciones de Quebec? — Vote-Scope',
    },
    metaDescription: {
      fr: 'Qui gagnerait si le Québec votait aujourd\'hui? Sondages provinciaux agrégés depuis l\'élection du 5 octobre 2026, projection des 127 circonscriptions de l\'Assemblée nationale et probabilités de majorité. Prochain scrutin : 7 octobre 2030.',
      en: 'Who would win if Quebec voted today? Provincial polls aggregated since the October 5, 2026 election, all 127 National Assembly ridings projected and majority odds. Next election: October 7, 2030.',
      es: '¿Quién ganaría si Quebec votara hoy? Encuestas provinciales agregadas desde la elección del 5 de octubre de 2026, proyección de los 127 distritos de la Asamblea Nacional y probabilidades de mayoría. Próxima elección: 7 de octubre de 2030.',
    },
    baselineYear: 2026,
    seatsTotal: 127,
    byelections: false,
    mapCenter: [52, -71],
    mapZoom: 5,
    idProp: 'CO_CEP',
    parties: ['pq', 'plq', 'pcq', 'qs', 'caq', 'qc_oth', 'qc_ind'],
    slug: { en: 'quebec', fr: 'quebec' },
    currentPage: 'canada',
    // Date fixée par la Loi électorale : premier lundi d'octobre de la
    // quatrième année suivant l'élection précédente.
    electionDate: '2030-10-07',
    countdown: {
      title: { fr: 'Le Québec vote le 7 octobre 2030.', en: 'Quebec votes on October 7, 2030.', es: 'Quebec vota el 7 de octubre de 2030.' },
      kicker: { fr: 'Prochaine élection générale', en: 'Next general election', es: 'Próxima elección general' },
    },
  },

  usHouse: {
    id: 'us-house',
    // Entre deux élections depuis le 30 novembre 2026 : projection des
    // élections du 7 novembre 2028 sur la base des résultats du 3 novembre
    // 2026. La projection d'avant-vote de 2026 est archivée dans
    // src/data/us-house-2026-eve/.
    phase: 'between',
    expectedCycle: 'us_house_2028',
    dataPath: 'us-house',
    geoPath: 'us-house',
    heroTitle: {
      fr: 'Chambre des <em>représentants</em>',
      en: 'U.S. <em>House</em>',
      es: 'Cámara de <em>Representantes</em>',
    },
    institution: {
      fr: 'La Chambre élue le 3 novembre 2026',
      en: 'The House elected on November 3, 2026',
      es: 'La Cámara elegida el 3 de noviembre de 2026',
    },
    source: {
      fr: 'Sources : Cook Political Report, Inside Elections, sondages publics',
      en: 'Sources: Cook Political Report, Inside Elections, public polling',
      es: 'Fuentes: Cook Political Report, Inside Elections, encuestas públicas',
    },
    mapSubtitle: {
      fr: 'Projection par district à partir des résultats du 3 novembre 2026. Aucun sondage national n’a encore été publié depuis le scrutin : la projection bougera avec les premiers.',
      en: 'District projection built on the November 3, 2026 results. No national poll has been published since the election yet: the projection will move with the first ones.',
      es: 'Proyección por distrito a partir de los resultados del 3 de noviembre de 2026. Aún no se ha publicado ninguna encuesta nacional desde la elección: la proyección se moverá con las primeras.',
    },
    pageTitle: {
      fr: 'Élections américaines 2028 : qui contrôlera la Chambre ? Projection — Vote-Scope',
      en: '2028 House Forecast: Who Will Control the House? — Vote-Scope',
      es: 'Elecciones de EE. UU. 2028: ¿quién controlará la Cámara? Pronóstico — Vote-Scope',
    },
    metaDescription: {
      fr: 'Qui contrôlerait la Chambre des représentants si les Américains votaient aujourd’hui ? Projection des 435 districts pour le 7 novembre 2028, à partir des mi-mandats de 2026 remportés par les démocrates, et probabilités de majorité.',
      en: 'Who would control the House if Americans voted today? All 435 districts projected for November 7, 2028, built on the 2026 midterms won by the Democrats, with majority odds.',
      es: '¿Quién controlaría la Cámara de Representantes si se votara hoy? Proyección de los 435 distritos para el 7 de noviembre de 2028, a partir de las intermedias de 2026 ganadas por los demócratas, y probabilidades de mayoría.',
    },
    baselineYear: 2026,
    seatsTotal: 435,
    byelections: false,
    mapCenter: [39, -98],
    mapZoom: 4,
    idProp: 'FEDNUM',
    parties: ['us_dem', 'us_rep', 'us_oth'],
    slug: { en: 'house', fr: 'chambre' },
    currentPage: 'us',
    // Élections générales : mardi suivant le premier lundi de novembre.
    electionDate: '2028-11-07',
    countdown: {
      title: { fr: 'Les Américains élisent la Chambre le 7 novembre 2028.', en: 'Americans elect the House on November 7, 2028.', es: 'Los estadounidenses eligen la Cámara el 7 de noviembre de 2028.' },
      kicker: { fr: 'Prochaines élections', en: 'Next election', es: 'Próximas elecciones' },
    },
  },

  usSenate: {
    id: 'us-senate',
    // Entre deux élections depuis le 1er décembre 2026 : projection des
    // élections sénatoriales du 7 novembre 2028 (34 sièges de classe III et
    // la partielle du Tennessee). La projection d'avant-vote de 2026 est
    // archivée dans src/data/us-senate-2026-eve/.
    phase: 'between',
    expectedCycle: 'us_senate_2028',
    dataPath: 'us-senate',
    geoPath: 'us-senate',
    heroTitle: {
      fr: 'Sénat <em>américain</em>',
      en: 'U.S. <em>Senate</em>',
      es: 'Senado <em>de EE. UU.</em>',
    },
    institution: {
      fr: 'Le Sénat élu le 3 novembre 2026',
      en: 'The Senate elected on November 3, 2026',
      es: 'El Senado elegido el 3 de noviembre de 2026',
    },
    source: {
      fr: 'Sources : résultats officiels des États, MIT Election Lab, sondages publics',
      en: 'Sources: official state results, MIT Election Lab, public polling',
      es: 'Fuentes: resultados oficiales de los estados, MIT Election Lab, encuestas públicas',
    },
    mapSubtitle: {
      fr: 'Projection des 35 sièges en jeu le 7 novembre 2028, à partir de leur dernier scrutin (2022, ou 2026 en Floride et en Ohio). Aucun sondage n’a encore été publié depuis les mi-mandats. Les États sans course restent en gris.',
      en: 'Projection for the 35 seats up on November 7, 2028, built on each seat’s last election (2022, or 2026 in Florida and Ohio). No poll has been published since the midterms yet. States with no race stay greyed out.',
      es: 'Proyección de los 35 escaños en juego el 7 de noviembre de 2028, a partir de su última elección (2022, o 2026 en Florida y Ohio). Aún no se ha publicado ninguna encuesta desde las intermedias. Los estados sin carrera quedan en gris.',
    },
    pageTitle: {
      fr: 'Sénat américain 2028 : qui contrôlera le Sénat ? Projection — Vote-Scope',
      en: '2028 Senate Forecast: Who Will Control the Senate? — Vote-Scope',
      es: 'Senado de EE. UU. 2028: ¿quién controlará el Senado? Pronóstico — Vote-Scope',
    },
    metaDescription: {
      fr: 'Qui contrôlerait le Sénat si les Américains votaient aujourd’hui ? Projection des 35 sièges en jeu le 7 novembre 2028, après les mi-mandats de 2026 remportés par les démocrates, et probabilités de majorité.',
      en: 'Who would control the Senate if Americans voted today? All 35 seats up on November 7, 2028 projected, after the 2026 midterms won by the Democrats, with majority odds.',
      es: '¿Quién controlaría el Senado si se votara hoy? Proyección de los 35 escaños en juego el 7 de noviembre de 2028, tras las intermedias de 2026 ganadas por los demócratas, y probabilidades de mayoría.',
    },
    baselineYear: 2022,
    seatsTotal: 100,
    byelections: false,
    mapCenter: [39, -98],
    mapZoom: 4,
    idProp: 'riding_id',
    parties: ['us_dem', 'us_rep'],
    slug: { en: 'senate', fr: 'senat' },
    currentPage: 'us',
    // Élections générales : mardi suivant le premier lundi de novembre.
    electionDate: '2028-11-07',
    countdown: {
      title: { fr: 'Les Américains renouvellent le tiers du Sénat le 7 novembre 2028.', en: 'Americans elect a third of the Senate on November 7, 2028.', es: 'Los estadounidenses renuevan un tercio del Senado el 7 de noviembre de 2028.' },
      kicker: { fr: 'Prochaines élections', en: 'Next election', es: 'Próximas elecciones' },
    },
  },

  usGovernor: {
    id: 'us-governor',
    // Entre deux élections depuis le 1er décembre 2026 : projection des 11
    // courses du 7 novembre 2028 sur la base des derniers résultats de chaque
    // État (2024, ou 2026 pour le New Hampshire et le Vermont). La projection
    // d'avant-vote de 2026 est archivée dans src/data/us-governor-2026-eve/.
    phase: 'between',
    expectedCycle: 'us_governor_2028',
    dataPath: 'us-governor',
    geoPath: 'us-governor',
    heroTitle: {
      fr: 'Gouverneurs <em>am\u00e9ricains</em>',
      en: 'U.S. <em>Governors</em>',
      es: 'Gobernadores <em>de EE. UU.</em>',
    },
    institution: {
      fr: 'Les 50 gouverneurs après les élections du 3 novembre 2026',
      en: 'The 50 governorships after the November 3, 2026 elections',
      es: 'Las 50 gobernaciones tras las elecciones del 3 de noviembre de 2026',
    },
    source: {
      fr: 'Sources : résultats officiels 2024 et 2026, PVI de Cook, vote national à la Chambre',
      en: 'Sources: 2024 and 2026 official results, Cook PVI, national House vote',
      es: 'Fuentes: resultados oficiales de 2024 y 2026, PVI de Cook, voto nacional a la Cámara',
    },
    mapSubtitle: {
      fr: 'Projection des 11 courses du 7 novembre 2028, à partir du dernier résultat de chaque État. Aucun sondage n’a encore été publié : la projection bougera avec les premiers. Les 39 États sans élection restent en gris.',
      en: 'Projection for the 11 races of November 7, 2028, built on each state’s latest result. No poll has been published yet: the projection will move with the first ones. The 39 states not voting stay greyed out.',
      es: 'Proyección de las 11 contiendas del 7 de noviembre de 2028, a partir del último resultado de cada estado. Aún no se ha publicado ninguna encuesta: la proyección se moverá con las primeras. Los 39 estados sin elección quedan en gris.',
    },
    pageTitle: {
      fr: 'Gouverneurs 2028 : les 11 courses État par État, projection — Vote-Scope',
      en: '2028 Governor Races: All 11 States Forecast — Vote-Scope',
      es: 'Gobernaciones 2028: las 11 contiendas estado por estado, pronóstico — Vote-Scope',
    },
    metaDescription: {
      fr: 'Onze États élisent leur gouverneur le 7 novembre 2028, dont deux sièges ouverts (Montana, Utah). Notre projection pour chaque course, à partir des derniers résultats, et les résultats de 2026.',
      en: 'Eleven states elect a governor on November 7, 2028, including two open seats (Montana, Utah). Our projection for every race, built on the latest results, plus the 2026 results.',
      es: 'Once estados eligen gobernador el 7 de noviembre de 2028, con dos escaños abiertos (Montana, Utah). Nuestra proyección para cada contienda, a partir de los últimos resultados, y los resultados de 2026.',
    },
    baselineYear: 2024,
    seatsTotal: 50,
    byelections: false,
    mapCenter: [39, -98],
    mapZoom: 4,
    idProp: 'riding_id',
    parties: ['us_dem', 'us_rep'],
    slug: { en: 'governors', fr: 'gouverneurs' },
    currentPage: 'us',
    // Élections générales : mardi suivant le premier lundi de novembre.
    electionDate: '2028-11-07',
    countdown: {
      title: { fr: 'Onze États élisent leur gouverneur le 7 novembre 2028.', en: 'Eleven states elect a governor on November 7, 2028.', es: 'Once estados eligen gobernador el 7 de noviembre de 2028.' },
      kicker: { fr: 'Prochaines élections', en: 'Next election', es: 'Próximas elecciones' },
    },
  },

  uk: {
    id: 'uk',
    dataPath: 'uk',
    geoPath: 'uk',
    heroTitle: {
      fr: 'Prévision <em>britannique</em>',
      en: 'U.K. <em>General Election</em>',
      es: 'Pronóstico <em>británico</em>',
    },
    institution: {
      fr: 'Composition actuelle de la Chambre des communes',
      en: 'Current House of Commons Composition',
      es: 'Composición actual de la Cámara de los Comunes',
    },
    source: {
      fr: 'Sources : Electoral Commission, firmes de sondage publiques',
      en: 'Sources: Electoral Commission, public polling firms',
      es: 'Fuentes: Electoral Commission, sondeadoras públicas',
    },
    mapSubtitle: {
      fr: 'Projection par circonscription basée sur les résultats 2024, les sondages nationaux et les tendances régionales.',
      en: 'Constituency projection based on 2024 results, national polling and regional trends.',
      es: 'Proyección por circunscripción basada en los resultados de 2024, las encuestas nacionales y las tendencias regionales.',
    },
    pageTitle: {
      fr: 'Qui va gagner la prochaine élection au Royaume-Uni ? — Vote-Scope',
      en: 'Who Will Win the Next UK General Election? — Vote-Scope',
      es: '¿Quién ganará las próximas elecciones del Reino Unido? — Vote-Scope',
    },
    metaDescription: {
      fr: 'Qui va gagner la prochaine élection générale au Royaume-Uni? Sondages nationaux agrégés, projection des 650 sièges des Communes, sièges marginaux et probabilités de majorité. Mise à jour continue.',
      en: 'Who wins the next UK general election? National polls aggregated, all 650 House of Commons seats projected, marginal seats and majority odds. Updated with every new poll.',
      es: '¿Quién gana las próximas elecciones generales del Reino Unido? Encuestas agregadas, 650 escaños de los Comunes proyectados, escaños marginales y probabilidades de mayoría. Actualizado continuamente.',
    },
    baselineYear: 2024,
    seatsTotal: 650,
    byelections: false,
    mapCenter: [54, -2.5],
    mapZoom: 5,
    idProp: 'FEDNUM',
    parties: ['uk_lab', 'uk_con', 'uk_ld', 'uk_snp', 'uk_grn', 'uk_pc', 'uk_ref', 'uk_oth'],
    slug: { en: 'uk', fr: 'uk' },
    currentPage: 'uk',
  },
};

/** Type describing the runtime shape of `web_data/<jurisdiction>/latest.json`. */
export interface ProjectionParty {
  party: string;
  label_en: string;
  label_fr: string;
  color: string;
  vote_mean: number;
  vote_sd: number;
  vote_ci_low_80: number;
  vote_ci_high_80: number;
  trend_7d: number;
  trend_direction: 'up' | 'down' | 'flat';
  seats_projected: number;
  seats_mean: number;
  seats_median: number;
  seats_ci_low_80: number;
  seats_ci_high_80: number;
  /** 95 % — publié depuis toujours, resté hors des types jusqu'ici. */
  seats_ci_low_95?: number;
  seats_ci_high_95?: number;
  vote_ci_low_95?: number;
  vote_ci_high_95?: number;
  p_majority: number;
  p_largest: number;
  p_strict_largest?: number;
  p_tied_largest?: number;
  /**
   * Probabilité de finir DEUXIÈME en sièges. Ajoutée au moteur le 2026-09-14 :
   * facultative parce qu'un `latest.json` produit avant cette date ne la porte
   * pas, et que le site doit rester constructible sur un run antérieur.
   */
  p_second?: number;
  p_strict_second?: number;
  p_tied_second?: number;
}

/** Résumé compact d'un run archivé (web_data/<juridiction>/runs/index.json). */
export interface PreviousRun {
  run_date: string;
  n_polls?: number;
  mode?: string;
  /** Sièges moyens par parti. Parti ABSENT = aucune projection ce run-là. */
  seats: Record<string, number>;
}

export interface ProjectionMeta {
  run_date: string;
  election_cycle: string;
  n_polls: number;
  mode: string;
  majority_threshold: number;
  total_seats: number;
  n_simulations: number;
  pipeline_version: string;
}

export interface ProjectionData {
  meta: ProjectionMeta;
  parties: ProjectionParty[];
  current_composition: Record<string, number>;
  ridings: unknown[];
  race_ratings?: unknown;
  polls_history?: unknown;
  tipping_points?: unknown;
  previous_runs?: PreviousRun[];
  byelections?: unknown;
}
