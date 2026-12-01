/**
 * Polls-hub registry — one config per jurisdiction drives BOTH the hub routes
 * and the aggregate og:image, so adding a jurisdiction is a single entry, not
 * 15 bespoke files (uniformity principle, cf. memory feedback_uniformity).
 *
 * `base[lang]` is the path prefix (mirrors each jurisdiction's existing
 * projection/riding routes) and `seg[lang]` the localized "polls" segment.
 * Full hub URL = `${base[lang]}/${seg[lang]}/`.
 */
export type HubLang = 'en' | 'fr' | 'es';

export interface HubCopy {
  eyebrow: string;
  h1: string;
  lede1: string;
  lede2: string;
  ogEyebrow: string;
  ogTitle: string;
  /** Titre de PAGE quand le mot cherché diffère du nôtre.
   *  « intentions de vote » ne fait AUCUNE impression de recherche,
   *  dans aucun pays ; « sondage » en fait 39 600 pour la France et
   *  1 100 pour le Québec (Bing, 2026-09-19). `ogTitle` reste intact :
   *  il alimente les cartes sociales, pas la recherche. */
  seoTitle?: string;
  ogSub: string;
}

export interface PollsHubConfig {
  webKey: string;
  currentPage: string;            // EditorialLayout nav key
  langs: HubLang[];
  base: Record<HubLang, string>;  // path prefix per language
  seg: Record<HubLang, string>;   // localized "polls" segment
  copy: Record<HubLang, HubCopy>;
  /** Barre de navigation à afficher quand la clé n'est pas une juridiction
   *  (archive d'un cycle clos : « quebec-2026 » → nav du Québec). */
  navKey?: string;
}

const SEG: Record<HubLang, string> = { en: 'polls', fr: 'sondages', es: 'sondeos' };
const SITE = 'https://vote-scope.com';

export const POLLS_HUBS: Record<string, PollsHubConfig> = {
  spain: {
    webKey: 'spain', currentPage: 'spain', langs: ['en', 'fr', 'es'], seg: SEG,
    base: { en: '/en/spain', fr: '/fr/spain', es: '/es/spain' },
    copy: {
      en: { eyebrow: 'Polls · Spain · Congress of Deputies', h1: 'Spanish election polls',
        lede1: 'PP, PSOE, Vox, Sumar, Podemos and the regional parties: every published national poll on voting intention for the Congress, pollster by pollster.',
        lede2: 'Vote-Scope aggregates them, corrects each pollster for its measured lean, and projects all 350 seats province by province. Below: the trend against the model estimate, then the full table.',
        ogEyebrow: 'POLLS · SPAIN', ogTitle: 'Spanish election polls', seoTitle: 'Spain Election Polls 2026', ogSub: 'Vote-Scope · Congress of Deputies' },
      fr: { eyebrow: 'Sondages · Espagne · Congrès des députés', h1: 'Les sondages des élections espagnoles',
        lede1: 'PP, PSOE, Vox, Sumar, Podemos et les partis régionaux : chaque sondage national publié sur les intentions de vote au Congrès, institut par institut.',
        lede2: 'Vote-Scope les agrège, corrige chaque institut de son biais mesuré et projette les 350 sièges province par province. Ci-dessous : la tendance face à l’estimation du modèle, puis le tableau complet.',
        ogEyebrow: 'SONDAGES · ESPAGNE', ogTitle: 'Sondages des élections espagnoles', seoTitle: 'Sondages élections Espagne 2026', ogSub: 'Vote-Scope · Congrès des députés' },
      es: { eyebrow: 'Encuestas · España · Congreso de los Diputados', h1: 'Encuestas electorales de España',
        lede1: 'PP, PSOE, Vox, Sumar, Podemos y los partidos regionales: todas las encuestas nacionales publicadas sobre intención de voto al Congreso, empresa por empresa.',
        lede2: 'Vote-Scope las agrega, corrige el sesgo medido de cada empresa y proyecta los 350 escaños provincia por provincia. Abajo: la tendencia frente a la estimación del modelo, y la tabla completa.',
        ogEyebrow: 'ENCUESTAS · ESPAÑA', ogTitle: 'Encuestas electorales de España', seoTitle: 'Encuestas electorales elecciones generales 2026', ogSub: 'Vote-Scope · Congreso de los Diputados' },
    },
  },
  'us-house': {
    webKey: 'us-house', currentPage: 'us', langs: ['en', 'fr', 'es'], seg: SEG,
    base: { en: '/en/us/house', fr: '/fr/us/chambre', es: '/es/us/house' },
    copy: {
      en: { eyebrow: 'Polls · U.S. House of Representatives · 2028 cycle', h1: 'U.S. House generic-ballot polls',
        lede1: 'Which party would control the House if Americans voted today? The <em>generic ballot</em> asks voters whether they would back the Democrat or the Republican in their district. These are the national polls published since the November 3, 2026 midterms.',
        lede2: 'Vote-Scope gathers every published national poll and runs it through its model to project seats. Below: the trend against the model estimate, then the full poll-by-poll table. The polls of the 2026 election, with our final pre-election estimate, are <a href="/en/us/house/polls/2026/">archived here</a>.',
        ogEyebrow: 'POLLS · U.S. HOUSE', ogTitle: 'Generic Ballot — U.S. House', ogSub: 'Vote-Scope average · 2028 cycle' },
      fr: { eyebrow: 'Sondages · Chambre des représentants des États-Unis · cycle 2028', h1: 'Sondages sur le vote à la Chambre des États-Unis',
        lede1: 'Quel parti contrôlerait la Chambre si les Américains votaient aujourd’hui ? Le <em>vote générique</em> demande aux électeurs s’ils voteraient pour le démocrate ou le républicain dans leur district. Voici les sondages nationaux publiés depuis les mi-mandats du 3 novembre 2026.',
        lede2: 'Vote-Scope réunit chaque sondage national publié et le traduit, par son modèle, en projection de sièges. Ci-dessous : la tendance face à l’estimation du modèle, puis le tableau complet, sondage par sondage. Les sondages de l’élection de 2026, avec notre dernière estimation avant le vote, sont <a href="/fr/us/chambre/sondages/2026/">archivés ici</a>.',
        ogEyebrow: 'SONDAGES · CHAMBRE US', ogTitle: 'Vote générique — Chambre US', ogSub: 'Moyenne Vote-Scope · cycle 2028' },
      es: { eyebrow: 'Encuestas · Cámara de Representantes de EE. UU. · ciclo 2028', h1: 'Encuestas del voto genérico para la Cámara de EE. UU.',
        lede1: '¿Qué partido controlaría la Cámara si se votara hoy? El <em>voto genérico</em> pregunta a los votantes si apoyarían al demócrata o al republicano en su distrito. Estas son las encuestas nacionales publicadas desde las intermedias del 3 de noviembre de 2026.',
        lede2: 'Vote-Scope reúne todas las encuestas nacionales publicadas y, con su modelo, las convierte en una proyección de escaños. Abajo: la tendencia frente a la estimación del modelo, y la tabla completa encuesta por encuesta. Las encuestas de la elección de 2026, con nuestra última estimación antes del voto, están <a href="/es/us/house/sondeos/2026/">archivadas aquí</a>.',
        ogEyebrow: 'SONDEOS · CÁMARA US', ogTitle: 'Voto genérico — Cámara US', ogSub: 'Promedio Vote-Scope · ciclo 2028' },
    },
  },
  'us-senate': {
    webKey: 'us-senate', currentPage: 'us', langs: ['en', 'fr', 'es'], seg: SEG,
    base: { en: '/en/us/senate', fr: '/fr/us/senat', es: '/es/us/senate' },
    copy: {
      en: { eyebrow: 'Polls · U.S. Senate · 2028 cycle', h1: 'Senate polling',
        lede1: 'Which party would control the Senate if Americans voted today? These are the polls published since the November 3, 2026 midterms for the 35 seats up in 2028, race by race.',
        lede2: 'Vote-Scope aggregates them and projects the chamber. Below: the trend against the model estimate, then the full poll-by-poll table. The polls of the 2026 election, with our final pre-election estimate, are <a href="/en/us/senate/polls/2026/">archived here</a>.',
        ogEyebrow: 'POLLS · U.S. SENATE', ogTitle: 'U.S. Senate polling', ogSub: 'Vote-Scope · 2028 cycle' },
      fr: { eyebrow: 'Sondages · Sénat des États-Unis · cycle 2028', h1: 'Sondages pour le Sénat',
        lede1: 'Quel parti contrôlerait le Sénat si les Américains votaient aujourd’hui ? Voici les sondages publiés depuis les mi-mandats du 3 novembre 2026 pour les 35 sièges en jeu en 2028, course par course.',
        lede2: 'Vote-Scope les agrège et projette la chambre. Ci-dessous : la tendance face à l’estimation du modèle, puis le tableau complet. Les sondages de l’élection de 2026, avec notre dernière estimation avant le vote, sont <a href="/fr/us/senat/sondages/2026/">archivés ici</a>.',
        ogEyebrow: 'SONDAGES · SÉNAT US', ogTitle: 'Sondages pour le Sénat US', ogSub: 'Vote-Scope · cycle 2028' },
      es: { eyebrow: 'Encuestas · Senado de EE. UU. · ciclo 2028', h1: 'Encuestas para el Senado',
        lede1: '¿Qué partido controlaría el Senado si se votara hoy? Estas son las encuestas publicadas desde las intermedias del 3 de noviembre de 2026 para los 35 escaños en juego en 2028, contienda por contienda.',
        lede2: 'Vote-Scope las agrega y proyecta la cámara. Abajo: la tendencia frente a la estimación del modelo, y la tabla completa, sondeo por sondeo. Las encuestas de la elección de 2026, con nuestra última estimación antes del voto, están <a href="/es/us/senate/sondeos/2026/">archivadas aquí</a>.',
        ogEyebrow: 'SONDEOS · SENADO US', ogTitle: 'Encuestas para el Senado US', ogSub: 'Vote-Scope · ciclo 2028' },
    },
  },
  'us-governor': {
    webKey: 'us-governor', currentPage: 'us', langs: ['en', 'fr', 'es'], seg: SEG,
    base: { en: '/en/us/governors', fr: '/fr/us/gouverneurs', es: '/es/us/gobernadores' },
    copy: {
      en: { eyebrow: 'Polls · U.S. governors · 2028 cycle', h1: 'Governor polling',
        lede1: 'Eleven states elect a governor on November 7, 2028, and two of those seats are open: Montana and Utah. These are the polls published since the November 3, 2026 elections, race by race.',
        lede2: 'Vote-Scope aggregates them and projects all fifty governorships. Below: the trend against the model estimate, then the full poll-by-poll table. The polls of the 2026 election, with our final pre-election estimate, are <a href="/en/us/governors/polls/2026/">archived here</a>.',
        ogEyebrow: 'POLLS · U.S. GOVERNORS', ogTitle: 'U.S. governor polling', ogSub: 'Vote-Scope · 2028 cycle' },
      fr: { eyebrow: 'Sondages · Gouverneurs américains · cycle 2028', h1: 'Sondages pour les gouverneurs',
        lede1: 'Onze États élisent un gouverneur le 7 novembre 2028, et deux de ces postes sont ouverts : le Montana et l’Utah. Voici les sondages publiés depuis les élections du 3 novembre 2026, course par course.',
        lede2: 'Vote-Scope les agrège et projette les cinquante postes. Ci-dessous : la tendance face à l’estimation du modèle, puis le tableau complet. Les sondages de l’élection de 2026, avec notre dernière estimation avant le vote, sont <a href="/fr/us/gouverneurs/sondages/2026/">archivés ici</a>.',
        ogEyebrow: 'SONDAGES · GOUVERNEURS US', ogTitle: 'Sondages pour les gouverneurs US', ogSub: 'Vote-Scope · cycle 2028' },
      es: { eyebrow: 'Encuestas · Gobernadores de EE. UU. · ciclo 2028', h1: 'Encuestas para gobernador',
        lede1: 'Once estados eligen gobernador el 7 de noviembre de 2028, y dos de esos puestos están abiertos: Montana y Utah. Estas son las encuestas publicadas desde las elecciones del 3 de noviembre de 2026, contienda por contienda.',
        lede2: 'Vote-Scope las agrega y proyecta las cincuenta gobernaciones. Abajo: la tendencia frente a la estimación del modelo, y la tabla completa, sondeo por sondeo. Las encuestas de la elección de 2026, con nuestra última estimación antes del voto, están <a href="/es/us/gobernadores/sondeos/2026/">archivadas aquí</a>.',
        ogEyebrow: 'SONDEOS · GOBERNADORES US', ogTitle: 'Encuestas para gobernador US', ogSub: 'Vote-Scope · ciclo 2028' },
    },
  },
  federal: {
    webKey: 'federal', currentPage: 'canada', langs: ['en', 'fr', 'es'], seg: SEG,
    base: { en: '/en/canada/federal', fr: '/fr/canada/federal', es: '/es/canada/federal' },
    copy: {
      en: { eyebrow: 'Polls · Canada · House of Commons', h1: 'Federal voting intention',
        lede1: 'Who forms the next government? Every published national poll on federal voting intention, pollster by pollster.',
        lede2: 'Vote-Scope aggregates them and projects seats in the Commons. Below: the trend against the model estimate, then the full table.',
        ogEyebrow: 'POLLS · CANADA FEDERAL', ogTitle: 'Federal voting intention', ogSub: 'Vote-Scope · House of Commons' },
      fr: { eyebrow: 'Sondages · Canada · Chambre des communes', h1: 'Intentions de vote fédérales',
        lede1: 'Qui formera le prochain gouvernement ? Chaque sondage national publié sur les intentions de vote fédérales, maison par maison.',
        lede2: 'Vote-Scope les agrège et projette les sièges aux Communes. Ci-dessous : la tendance face à l’estimation du modèle, puis le tableau complet.',
        ogEyebrow: 'SONDAGES · CANADA FÉDÉRAL', ogTitle: 'Intentions de vote fédérales', seoTitle: 'Sondages fédéraux au Canada', ogSub: 'Vote-Scope · Chambre des communes' },
      es: { eyebrow: 'Encuestas · Canadá · Cámara de los Comunes', h1: 'Intención de voto federal',
        lede1: '¿Quién formará el próximo gobierno? Cada encuesta nacional publicada sobre la intención de voto federal, encuestadora por encuestadora.',
        lede2: 'Vote-Scope las agrega y proyecta los escaños en los Comunes. Abajo: la tendencia frente a la estimación del modelo, y la tabla completa, sondeo por sondeo.',
        ogEyebrow: 'SONDEOS · CANADÁ FEDERAL', ogTitle: 'Intención de voto federal', ogSub: 'Vote-Scope · Cámara de los Comunes' },
    },
  },
  quebec: {
    webKey: 'quebec', currentPage: 'canada', langs: ['en', 'fr', 'es'], seg: SEG,
    base: { en: '/en/canada/quebec', fr: '/fr/canada/quebec', es: '/es/canada/quebec' },
    copy: {
      en: { eyebrow: 'Polls · Quebec · National Assembly', h1: 'Quebec voting intention',
        lede1: 'CAQ, PLQ, PQ, QS: every published provincial poll on Quebec voting intention, pollster by pollster.',
        lede2: 'Vote-Scope aggregates them and projects the National Assembly. Below: the trend against the model estimate, then the full table. The polls of the 2026 election are <a href="/en/canada/quebec/polls/2026/">archived here</a>.',
        ogEyebrow: 'POLLS · QUEBEC', ogTitle: 'Quebec voting intention', seoTitle: 'Quebec Election Polls', ogSub: 'Vote-Scope · National Assembly' },
      fr: { eyebrow: 'Sondages · Québec · Assemblée nationale', h1: 'Intentions de vote au Québec',
        lede1: 'CAQ, PLQ, PQ, QS : chaque sondage provincial publié sur les intentions de vote au Québec, maison par maison.',
        lede2: 'Vote-Scope les agrège et projette l’Assemblée nationale. Ci-dessous : la tendance face à l’estimation du modèle, puis le tableau complet. Les sondages de l’élection de 2026 sont <a href="/fr/canada/quebec/sondages/2026/">archivés ici</a>.',
        ogEyebrow: 'SONDAGES · QUÉBEC', ogTitle: 'Intentions de vote au Québec', seoTitle: 'Sondages élections Québec', ogSub: 'Vote-Scope · Assemblée nationale' },
      es: { eyebrow: 'Encuestas · Quebec · Asamblea Nacional', h1: 'Intención de voto en Quebec',
        lede1: 'CAQ, PLQ, PQ, QS: cada encuesta provincial publicada sobre la intención de voto en Quebec, encuestadora por encuestadora.',
        lede2: 'Vote-Scope las agrega y proyecta la Asamblea Nacional. Abajo: la tendencia frente a la estimación del modelo, y la tabla completa, sondeo por sondeo. Las encuestas de la elección de 2026 están <a href="/es/canada/quebec/sondeos/2026/">archivadas aquí</a>.',
        ogEyebrow: 'SONDEOS · QUEBEC', ogTitle: 'Intención de voto en Quebec', seoTitle: 'Encuestas elecciones Quebec', ogSub: 'Vote-Scope · Asamblea Nacional' },
    },
  },
  // Archive du cycle 2026 (bascule du desk vers qc_2030, 11 nov. 2026) : les
  // sondages publiés de l'élection de 2022 à la veille du 5 octobre 2026, avec
  // l'estimation du modèle de la veille. Données figées dans src/data/qc-2026-eve/.
  'quebec-2026': {
    webKey: 'quebec-2026', navKey: 'quebec', currentPage: 'canada', langs: ['en', 'fr', 'es'],
    seg: { en: 'polls/2026', fr: 'sondages/2026', es: 'sondeos/2026' },
    base: { en: '/en/canada/quebec', fr: '/fr/canada/quebec', es: '/es/canada/quebec' },
    copy: {
      en: { eyebrow: 'Polls · Quebec · October 5, 2026 election', h1: 'The polls of the 2026 Quebec election',
        lede1: 'Every provincial poll published between the 2022 election and the eve of the October 5, 2026 vote, pollster by pollster, with our model’s estimate on the eve.',
        lede2: 'The <a href="/en/canada/quebec/results/">results</a> and <a href="/en/track-record/quebec-2026/">our review</a> compare them with the vote. The polls since the election are on the <a href="/en/canada/quebec/polls/">current polls page</a>.',
        ogEyebrow: 'POLLS · QUEBEC 2026', ogTitle: 'The polls of the 2026 Quebec election', seoTitle: 'Quebec 2026 Election Polls', ogSub: 'Vote-Scope · National Assembly' },
      fr: { eyebrow: 'Sondages · Québec · Élection du 5 octobre 2026', h1: 'Les sondages de l’élection québécoise de 2026',
        lede1: 'Chaque sondage provincial publié entre l’élection de 2022 et la veille du vote du 5 octobre 2026, maison par maison, avec l’estimation de notre modèle la veille du scrutin.',
        lede2: 'Les <a href="/fr/canada/quebec/resultats/">résultats</a> et <a href="/fr/track-record/quebec-2026/">notre bilan</a> les comparent au vote. Les sondages publiés depuis l’élection sont sur la <a href="/fr/canada/quebec/sondages/">page Sondages</a>.',
        ogEyebrow: 'SONDAGES · QUÉBEC 2026', ogTitle: 'Les sondages de l’élection québécoise de 2026', seoTitle: 'Sondages élections Québec 2026', ogSub: 'Vote-Scope · Assemblée nationale' },
      es: { eyebrow: 'Encuestas · Quebec · Elección del 5 de octubre de 2026', h1: 'Las encuestas de la elección de Quebec de 2026',
        lede1: 'Cada encuesta provincial publicada entre la elección de 2022 y la víspera de la votación del 5 de octubre de 2026, encuestadora por encuestadora, con la estimación de nuestro modelo la víspera.',
        lede2: 'Los <a href="/es/canada/quebec/resultados/">resultados</a> y <a href="/es/track-record/quebec-2026/">nuestro balance</a> las comparan con el voto. Las encuestas publicadas desde la elección están en la <a href="/es/canada/quebec/sondeos/">página de encuestas</a>.',
        ogEyebrow: 'ENCUESTAS · QUEBEC 2026', ogTitle: 'Las encuestas de la elección de Quebec de 2026', seoTitle: 'Encuestas elecciones Quebec 2026', ogSub: 'Vote-Scope · Asamblea Nacional' },
    },
  },
  ontario: {
    webKey: 'ontario', currentPage: 'canada', langs: ['en', 'fr', 'es'], seg: SEG,
    base: { en: '/en/canada/ontario', fr: '/fr/canada/ontario', es: '/es/canada/ontario' },
    copy: {
      en: { eyebrow: 'Polls · Ontario · Legislative Assembly', h1: 'Ontario voting intention',
        lede1: 'PC, OLP, NDP, Greens: every published provincial poll on Ontario voting intention, pollster by pollster.',
        lede2: 'Vote-Scope aggregates them and projects Queen’s Park. Below: the trend against the model estimate, then the full table.',
        ogEyebrow: 'POLLS · ONTARIO', ogTitle: 'Ontario voting intention', ogSub: 'Vote-Scope · Legislative Assembly' },
      fr: { eyebrow: 'Sondages · Ontario · Assemblée législative', h1: 'Intentions de vote en Ontario',
        lede1: 'PC, PLO, NPD, Verts : chaque sondage provincial publié sur les intentions de vote en Ontario, maison par maison.',
        lede2: 'Vote-Scope les agrège et projette l’Assemblée législative. Ci-dessous : la tendance face à l’estimation du modèle, puis le tableau complet.',
        ogEyebrow: 'SONDAGES · ONTARIO', ogTitle: 'Intentions de vote en Ontario', seoTitle: 'Sondages élections Ontario', ogSub: 'Vote-Scope · Assemblée législative' },
      es: { eyebrow: 'Encuestas · Ontario · Asamblea Legislativa', h1: 'Intención de voto en Ontario',
        lede1: 'PC, OLP, NDP, Verdes: cada encuesta provincial publicada sobre la intención de voto en Ontario, encuestadora por encuestadora.',
        lede2: 'Vote-Scope las agrega y proyecta Queen’s Park. Abajo: la tendencia frente a la estimación del modelo, y la tabla completa, sondeo por sondeo.',
        ogEyebrow: 'SONDEOS · ONTARIO', ogTitle: 'Intención de voto en Ontario', ogSub: 'Vote-Scope · Asamblea Legislativa' },
    },
  },
  'british-columbia': {
    webKey: 'british-columbia', currentPage: 'canada', langs: ['en', 'fr', 'es'], seg: SEG,
    base: {
      en: '/en/canada/british-columbia',
      fr: '/fr/canada/colombie-britannique',
      es: '/es/canada/columbia-britanica',
    },
    copy: {
      en: { eyebrow: 'Polls · British Columbia · Legislative Assembly', h1: 'British Columbia voting intention',
        lede1: 'Conservatives, NDP, Greens: every provincial poll on BC voting intention published since the October 24, 2026 election, pollster by pollster.',
        lede2: 'Vote-Scope aggregates them and projects the Legislative Assembly. Below: the trend against the model estimate, then the full table. The polls of the 2026 election, with our final pre-election estimate, are <a href="/en/canada/british-columbia/polls/2026/">archived here</a>.',
        ogEyebrow: 'POLLS · BRITISH COLUMBIA', ogTitle: 'British Columbia voting intention', seoTitle: 'BC Election Polls', ogSub: 'Vote-Scope · Legislative Assembly' },
      fr: { eyebrow: 'Sondages · Colombie-Britannique · Assemblée législative', h1: 'Intentions de vote en Colombie-Britannique',
        lede1: 'Conservateurs, NPD, verts : chaque sondage provincial sur les intentions de vote britanno-colombiennes publié depuis l’élection du 24 octobre 2026, maison par maison.',
        lede2: 'Vote-Scope les agrège et projette l’Assemblée législative. Ci-dessous : la tendance face à l’estimation du modèle, puis le tableau complet. Les sondages de l’élection de 2026, avec notre dernière estimation avant le vote, sont <a href="/fr/canada/colombie-britannique/sondages/2026/">archivés ici</a>.',
        ogEyebrow: 'SONDAGES · COLOMBIE-BRITANNIQUE', ogTitle: 'Intentions de vote en Colombie-Britannique', seoTitle: 'Sondages élections Colombie-Britannique', ogSub: 'Vote-Scope · Assemblée législative' },
      es: { eyebrow: 'Encuestas · Columbia Británica · Asamblea Legislativa', h1: 'Intención de voto en Columbia Británica',
        lede1: 'Conservadores, NDP, verdes: cada encuesta provincial sobre la intención de voto en Columbia Británica publicada desde la elección del 24 de octubre de 2026, encuestadora por encuestadora.',
        lede2: 'Vote-Scope las agrega y proyecta la Asamblea Legislativa. Abajo: la tendencia frente a la estimación del modelo, y la tabla completa, sondeo por sondeo. Las encuestas de la elección de 2026, con nuestra última estimación antes del voto, están <a href="/es/canada/columbia-britanica/sondeos/2026/">archivadas aquí</a>.',
        ogEyebrow: 'SONDEOS · COLUMBIA BRITÁNICA', ogTitle: 'Intención de voto en Columbia Británica', seoTitle: 'Encuestas elecciones Columbia Británica', ogSub: 'Vote-Scope · Asamblea Legislativa' },
    },
  },
  // Archive du cycle 2026 (mi-mandats du 3 nov.) : données figées dans src/data/us-house-2026-eve/.
  'us-house-2026': {
    webKey: 'us-house-2026', navKey: 'us-house', currentPage: 'us', langs: ['en', 'fr', 'es'],
    seg: { en: 'polls/2026', fr: 'sondages/2026', es: 'sondeos/2026' },
    base: { en: '/en/us/house', fr: '/fr/us/chambre', es: '/es/us/house' },
    copy: {
      en: { eyebrow: 'Polls · U.S. House · November 3, 2026 midterms', h1: 'The generic-ballot polls of the 2026 midterms',
        lede1: 'Every published poll of the 2026 cycle, up to the eve of the November 3, 2026 vote, with our model’s estimate on the eve.',
        lede2: 'The results are on the <a href="/en/us/house/">U.S. House page</a> and in <a href="/en/track-record/">our track record</a>. Polls published since the election are on the <a href="/en/us/house/polls/">current polls page</a>.',
        ogEyebrow: 'POLLS · U.S. HOUSE 2026', ogTitle: 'The generic-ballot polls of the 2026 midterms', seoTitle: 'U.S. House 2026 Midterm Polls', ogSub: 'Vote-Scope · 2026 midterms' },
      fr: { eyebrow: 'Sondages · Chambre des représentants · mi-mandats du 3 novembre 2026', h1: 'Les sondages sur le vote générique des mi-mandats de 2026',
        lede1: 'Chaque sondage publié pendant le cycle 2026, jusqu’à la veille du vote du 3 novembre 2026, avec l’estimation de notre modèle la veille du scrutin.',
        lede2: 'Les résultats sont sur la <a href="/fr/us/chambre/">page Chambre des représentants</a> et dans <a href="/fr/track-record/">notre palmarès</a>. Les sondages publiés depuis l’élection sont sur la <a href="/fr/us/chambre/sondages/">page Sondages</a>.',
        ogEyebrow: 'SONDAGES · CHAMBRE DES REPRÉSENTANTS 2026', ogTitle: 'Les sondages sur le vote générique des mi-mandats de 2026', seoTitle: 'Sondages Chambre des représentants 2026', ogSub: 'Vote-Scope · mi-mandats 2026' },
      es: { eyebrow: 'Encuestas · Cámara de Representantes · elecciones intermedias del 3 de noviembre de 2026', h1: 'Las encuestas del voto genérico de las intermedias de 2026',
        lede1: 'Cada encuesta publicada durante el ciclo 2026, hasta la víspera de la votación del 3 de noviembre de 2026, con la estimación de nuestro modelo la víspera.',
        lede2: 'Los resultados están en la <a href="/es/us/house/">página Cámara de Representantes</a> y en <a href="/es/track-record/">nuestro historial</a>. Las encuestas publicadas desde la elección están en la <a href="/es/us/house/sondeos/">página de encuestas</a>.',
        ogEyebrow: 'SONDEOS · CÁMARA DE REPRESENTANTES 2026', ogTitle: 'Las encuestas del voto genérico de las intermedias de 2026', seoTitle: 'Encuestas Cámara de Representantes 2026', ogSub: 'Vote-Scope · intermedias 2026' },
    },
  },
  // Archive du cycle 2026 (mi-mandats du 3 nov.) : données figées dans src/data/us-senate-2026-eve/.
  'us-senate-2026': {
    webKey: 'us-senate-2026', navKey: 'us-senate', currentPage: 'us', langs: ['en', 'fr', 'es'],
    seg: { en: 'polls/2026', fr: 'sondages/2026', es: 'sondeos/2026' },
    base: { en: '/en/us/senate', fr: '/fr/us/senat', es: '/es/us/senate' },
    copy: {
      en: { eyebrow: 'Polls · U.S. Senate · November 3, 2026 midterms', h1: 'The Senate polls of the 2026 midterms',
        lede1: 'Every published poll of the 2026 cycle, up to the eve of the November 3, 2026 vote, with our model’s estimate on the eve.',
        lede2: 'The results are on the <a href="/en/us/senate/">U.S. Senate page</a> and in <a href="/en/track-record/">our track record</a>. Polls published since the election are on the <a href="/en/us/senate/polls/">current polls page</a>.',
        ogEyebrow: 'POLLS · U.S. SENATE 2026', ogTitle: 'The Senate polls of the 2026 midterms', seoTitle: 'U.S. Senate 2026 Midterm Polls', ogSub: 'Vote-Scope · 2026 midterms' },
      fr: { eyebrow: 'Sondages · Sénat · mi-mandats du 3 novembre 2026', h1: 'Les sondages du Sénat des mi-mandats de 2026',
        lede1: 'Chaque sondage publié pendant le cycle 2026, jusqu’à la veille du vote du 3 novembre 2026, avec l’estimation de notre modèle la veille du scrutin.',
        lede2: 'Les résultats sont sur la <a href="/fr/us/senat/">page Sénat</a> et dans <a href="/fr/track-record/">notre palmarès</a>. Les sondages publiés depuis l’élection sont sur la <a href="/fr/us/senat/sondages/">page Sondages</a>.',
        ogEyebrow: 'SONDAGES · SÉNAT 2026', ogTitle: 'Les sondages du Sénat des mi-mandats de 2026', seoTitle: 'Sondages Sénat américain 2026', ogSub: 'Vote-Scope · mi-mandats 2026' },
      es: { eyebrow: 'Encuestas · Senado · elecciones intermedias del 3 de noviembre de 2026', h1: 'Las encuestas del Senado de las intermedias de 2026',
        lede1: 'Cada encuesta publicada durante el ciclo 2026, hasta la víspera de la votación del 3 de noviembre de 2026, con la estimación de nuestro modelo la víspera.',
        lede2: 'Los resultados están en la <a href="/es/us/senate/">página Senado</a> y en <a href="/es/track-record/">nuestro historial</a>. Las encuestas publicadas desde la elección están en la <a href="/es/us/senate/sondeos/">página de encuestas</a>.',
        ogEyebrow: 'SONDEOS · SENADO 2026', ogTitle: 'Las encuestas del Senado de las intermedias de 2026', seoTitle: 'Encuestas Senado de EE. UU. 2026', ogSub: 'Vote-Scope · intermedias 2026' },
    },
  },
  // Archive du cycle 2026 (mi-mandats du 3 nov.) : données figées dans src/data/us-governor-2026-eve/.
  'us-governor-2026': {
    webKey: 'us-governor-2026', navKey: 'us-governor', currentPage: 'us', langs: ['en', 'fr', 'es'],
    seg: { en: 'polls/2026', fr: 'sondages/2026', es: 'sondeos/2026' },
    base: { en: '/en/us/governors', fr: '/fr/us/gouverneurs', es: '/es/us/gobernadores' },
    copy: {
      en: { eyebrow: 'Polls · U.S. governors · November 3, 2026 midterms', h1: 'The governor polls of the 2026 midterms',
        lede1: 'Every published poll of the 2026 cycle, up to the eve of the November 3, 2026 vote, with our model’s estimate on the eve.',
        lede2: 'The results are on the <a href="/en/us/governors/">U.S. governors page</a> and in <a href="/en/track-record/">our track record</a>. Polls published since the election are on the <a href="/en/us/governors/polls/">current polls page</a>.',
        ogEyebrow: 'POLLS · U.S. GOVERNORS 2026', ogTitle: 'The governor polls of the 2026 midterms', seoTitle: '2026 Governor Race Polls', ogSub: 'Vote-Scope · 2026 midterms' },
      fr: { eyebrow: 'Sondages · Gouverneurs · mi-mandats du 3 novembre 2026', h1: 'Les sondages des courses de gouverneur des mi-mandats de 2026',
        lede1: 'Chaque sondage publié pendant le cycle 2026, jusqu’à la veille du vote du 3 novembre 2026, avec l’estimation de notre modèle la veille du scrutin.',
        lede2: 'Les résultats sont sur la <a href="/fr/us/gouverneurs/">page Gouverneurs</a> et dans <a href="/fr/track-record/">notre palmarès</a>. Les sondages publiés depuis l’élection sont sur la <a href="/fr/us/gouverneurs/sondages/">page Sondages</a>.',
        ogEyebrow: 'SONDAGES · GOUVERNEURS 2026', ogTitle: 'Les sondages des courses de gouverneur des mi-mandats de 2026', seoTitle: 'Sondages gouverneurs américains 2026', ogSub: 'Vote-Scope · mi-mandats 2026' },
      es: { eyebrow: 'Encuestas · Gobernadores · elecciones intermedias del 3 de noviembre de 2026', h1: 'Las encuestas de gobernador de las intermedias de 2026',
        lede1: 'Cada encuesta publicada durante el ciclo 2026, hasta la víspera de la votación del 3 de noviembre de 2026, con la estimación de nuestro modelo la víspera.',
        lede2: 'Los resultados están en la <a href="/es/us/gobernadores/">página Gobernadores</a> y en <a href="/es/track-record/">nuestro historial</a>. Las encuestas publicadas desde la elección están en la <a href="/es/us/gobernadores/sondeos/">página de encuestas</a>.',
        ogEyebrow: 'SONDEOS · GOBERNADORES 2026', ogTitle: 'Las encuestas de gobernador de las intermedias de 2026', seoTitle: 'Encuestas gobernadores de EE. UU. 2026', ogSub: 'Vote-Scope · intermedias 2026' },
    },
  },
  // Archive du cycle bc_44 (scrutin anticipé du 24 oct. 2026) : src/data/british-columbia-2026-eve/.
  'british-columbia-2026': {
    webKey: 'british-columbia-2026', navKey: 'british-columbia', currentPage: 'canada', langs: ['en', 'fr', 'es'],
    seg: { en: 'polls/2026', fr: 'sondages/2026', es: 'sondeos/2026' },
    base: { en: '/en/canada/british-columbia', fr: '/fr/canada/colombie-britannique', es: '/es/canada/columbia-britanica' },
    copy: {
      en: { eyebrow: 'Polls · British Columbia · October 24, 2026 election', h1: 'The polls of the 2026 British Columbia election',
        lede1: 'Every provincial poll published between the 2024 election and the eve of the October 24, 2026 snap vote, pollster by pollster, with our model’s estimate on the eve.',
        lede2: 'The <a href="/en/canada/british-columbia/results/">results</a> and <a href="/en/track-record/">our track record</a> compare them with the vote. Polls published since the election are on the <a href="/en/canada/british-columbia/polls/">current polls page</a>.',
        ogEyebrow: 'POLLS · BRITISH COLUMBIA 2026', ogTitle: 'The polls of the 2026 British Columbia election', seoTitle: 'BC Election 2026 Polls', ogSub: 'Vote-Scope · Legislative Assembly' },
      fr: { eyebrow: 'Sondages · Colombie-Britannique · élection du 24 octobre 2026', h1: 'Les sondages de l’élection britanno-colombienne de 2026',
        lede1: 'Chaque sondage provincial publié entre l’élection de 2024 et la veille du scrutin anticipé du 24 octobre 2026, maison par maison, avec l’estimation de notre modèle la veille du vote.',
        lede2: 'Les <a href="/fr/canada/colombie-britannique/resultats/">résultats</a> et <a href="/fr/track-record/">notre palmarès</a> les comparent au vote. Les sondages publiés depuis l’élection sont sur la <a href="/fr/canada/colombie-britannique/sondages/">page Sondages</a>.',
        ogEyebrow: 'SONDAGES · COLOMBIE-BRITANNIQUE 2026', ogTitle: 'Les sondages de l’élection britanno-colombienne de 2026', seoTitle: 'Sondages élections Colombie-Britannique 2026', ogSub: 'Vote-Scope · Assemblée législative' },
      es: { eyebrow: 'Encuestas · Columbia Británica · elección del 24 de octubre de 2026', h1: 'Las encuestas de la elección de Columbia Británica de 2026',
        lede1: 'Cada encuesta provincial publicada entre la elección de 2024 y la víspera de la elección anticipada del 24 de octubre de 2026, encuestadora por encuestadora, con la estimación de nuestro modelo la víspera.',
        lede2: 'Los <a href="/es/canada/columbia-britanica/resultados/">resultados</a> y <a href="/es/track-record/">nuestro historial</a> las comparan con el voto. Las encuestas publicadas desde la elección están en la <a href="/es/canada/columbia-britanica/sondeos/">página de encuestas</a>.',
        ogEyebrow: 'SONDEOS · COLUMBIA BRITÁNICA 2026', ogTitle: 'Las encuestas de la elección de Columbia Británica de 2026', seoTitle: 'Encuestas elecciones Columbia Británica 2026', ogSub: 'Vote-Scope · Asamblea Legislativa' },
    },
  },
  uk: {
    webKey: 'uk', currentPage: 'uk', langs: ['en', 'fr', 'es'], seg: SEG,
    base: { en: '/en/uk', fr: '/fr/uk', es: '/es/uk' },
    copy: {
      en: { eyebrow: 'Polls · United Kingdom · Westminster', h1: 'UK voting intention',
        lede1: 'Labour, Conservatives, Reform, Lib Dems and the rest: every published national poll for the next UK general election, pollster by pollster.',
        lede2: 'Vote-Scope aggregates them and projects seats at Westminster. Below: the trend against the model estimate, then the full table.',
        ogEyebrow: 'POLLS · UNITED KINGDOM', ogTitle: 'UK voting intention', ogSub: 'Vote-Scope · Westminster' },
      fr: { eyebrow: 'Sondages · Royaume-Uni · Westminster', h1: 'Intentions de vote au Royaume-Uni',
        lede1: 'Travaillistes, Conservateurs, Reform, Lib Dems et les autres : chaque sondage national publié pour les prochaines législatives britanniques, maison par maison.',
        lede2: 'Vote-Scope les agrège et projette les sièges à Westminster. Ci-dessous : la tendance face à l’estimation du modèle, puis le tableau complet.',
        ogEyebrow: 'SONDAGES · ROYAUME-UNI', ogTitle: 'Intentions de vote au Royaume-Uni', ogSub: 'Vote-Scope · Westminster' },
      es: { eyebrow: 'Encuestas · Reino Unido · Westminster', h1: 'Intención de voto en el Reino Unido',
        lede1: 'Laboristas, Conservadores, Reform, Liberaldemócratas y el resto: cada encuesta nacional publicada para las próximas legislativas británicas, encuestadora por encuestadora.',
        lede2: 'Vote-Scope las agrega y proyecta los escaños en Westminster. Abajo: la tendencia frente a la estimación del modelo, y la tabla completa, sondeo por sondeo.',
        ogEyebrow: 'SONDEOS · REINO UNIDO', ogTitle: 'Intención de voto en el Reino Unido', ogSub: 'Vote-Scope · Westminster' },
    },
  },
};

/** Full hub URL for a jurisdiction + language (trailing slash). */
export function hubUrl(cfg: PollsHubConfig, lang: HubLang): string {
  return `${cfg.base[lang]}/${cfg.seg[lang]}/`;
}

/** Absolute canonical + alternates map for a hub. */
export function hubLinks(cfg: PollsHubConfig, lang: HubLang): {
  canonical: string;
  alternates: Partial<Record<HubLang, string>>;
} {
  const canonical = `${SITE}${hubUrl(cfg, lang)}`;
  const alternates: Partial<Record<HubLang, string>> = {};
  for (const l of cfg.langs) alternates[l] = `${SITE}${hubUrl(cfg, l)}`;
  return { canonical, alternates };
}
