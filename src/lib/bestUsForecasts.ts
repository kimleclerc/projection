/**
 * « Les 10 meilleurs modèles de prévision électorale aux États-Unis » —
 * format « chacun est le meilleur pour quelque chose », en/fr/es.
 *
 * Règle de rédaction : chaque superlatif doit être vérifiable. Les scores
 * viennent de models/docs/backtests/us_2026-11-03_criteres_nyt/classement_ap.json
 * (Brier du NYT recalculé sur les appels AP, courbes numérisées) et de
 * models/docs/backtests/us_2026-11-03_log_loss/rapport.md (tests d'égalité).
 * Ne jamais écrire que le NYT nous a classés : il ne l'a pas fait, c'est NOUS
 * qui avons appliqué sa méthode. Ne jamais inventer de note sur 10.
 * Résultats provisoires tant que la certification n'est pas complète.
 *
 * Le JSON-LD est construit ici (bestUsForecastsMeta) pour que les trois
 * pages publient exactement la même liste que celle qu'elles affichent.
 */

export type Locale = 'en' | 'fr' | 'es';

export const UPDATED = '2026-11-30';

export const PATHS: Record<Locale, string> = {
  en: 'https://vote-scope.com/en/us/best-election-forecasts/',
  fr: 'https://vote-scope.com/fr/us/meilleurs-modeles-de-prevision/',
  es: 'https://vote-scope.com/es/us/mejores-modelos-de-pronostico/',
};

export type Base = { id: string; name: string; url: string | Record<Locale, string>; score: number | null; us?: boolean };

// Score = Brier du dernier jour, Chambre + Sénat (428 courses).
export const BASE: Base[] = [
  { id: 'silver-bulletin', name: 'Silver Bulletin', url: 'https://www.natesilver.net/', score: 0.0225 },
  { id: 'vote-scope', name: 'Vote-Scope', url: { en: 'https://vote-scope.com/en/us/', fr: 'https://vote-scope.com/fr/us/', es: 'https://vote-scope.com/es/us/' }, score: 0.0289, us: true },
  { id: 'fiftyplusone', name: 'FiftyPlusOne', url: 'https://fiftyplusone.news/', score: 0.0265 },
  { id: 'race-to-the-wh', name: 'Race to the WH', url: 'https://www.racetothewh.com/', score: 0.0304 },
  { id: 'polymarket-and-kalshi', name: 'Polymarket & Kalshi', url: 'https://polymarket.com/', score: 0.0204 },
  { id: 'decision-desk-hq', name: 'Decision Desk HQ', url: 'https://decisiondeskhq.com/', score: 0.0312 },
  { id: 'the-economist', name: 'The Economist', url: 'https://www.economist.com/', score: null },
  { id: 'split-ticket', name: 'Split Ticket', url: 'https://www.theargumentmag.com/', score: null },
  { id: 'cook-political-report', name: 'Cook Political Report', url: 'https://www.cookpolitical.com/ratings', score: null },
  { id: 'sabato-s-crystal-ball', name: 'Sabato’s Crystal Ball', url: 'https://centerforpolitics.org/crystalball/', score: null },
];

type EntryCopy = { bestFor: string; kind: string; access: string; text: string };

export const ENTRIES: Record<Locale, EntryCopy[]> = {
  en: [
    { bestFor: 'Best overall track record', kind: 'Probabilistic model', access: 'Paid newsletter (model detail for subscribers)',
      text: 'Nate Silver’s model had the lowest final score of any forecasting model on the 2026 House and Senate combined, and it stayed near the top from late September onward. If you follow one forecaster for the U.S., the experience behind this one is hard to match.' },
    { bestFor: 'Best free forecast, and best model for governor races', kind: 'Probabilistic model', access: 'Free, no account',
      text: 'Vote-Scope publishes free probabilistic forecasts for every House, Senate and governor race, in English, French and Spanish, alongside forecasts for Canada, Quebec, the United Kingdom, France and Spain. Its main model, Harfang des neiges, had the best final score of any forecasting model on the 34 governor races, and finished third among models on the House and Senate combined.' },
    { bestFor: 'Closest challenger on Congress', kind: 'Probabilistic model', access: 'Website; data by API key',
      text: 'FiftyPlusOne finished second among models on the House and Senate combined. Its edge over Vote-Scope on those 428 races is small enough that it falls within the statistical noise of a single election.' },
    { bestFor: 'Best final Senate forecast', kind: 'Probabilistic model and polling average', access: 'Free',
      text: 'On the 33 Senate races, Race to the WH had the lowest final score of any source we scored, models and markets alike. Its House forecast was less accurate.' },
    { bestFor: 'Sharpest election-eve odds', kind: 'Prediction markets (prices, not forecasts)', access: 'Free to view',
      text: 'On the eve of the vote, market prices beat every model on the House and Senate. Earlier in the campaign the picture was different: from late September to election day, Silver Bulletin and FiftyPlusOne averaged better scores. A price tells you what traders believe; it does not explain why.' },
    { bestFor: 'Best for election-night race calls', kind: 'Race calls and probabilistic model', access: 'Free results; forecast data sold to media',
      text: 'DDHQ is best known for calling races on election night and several news outlets use its calls. Its pre-election model was less accurate than the leaders in 2026.' },
    { bestFor: 'Best for international readers', kind: 'Probabilistic model', access: 'Subscription',
      text: 'The Economist’s model comes with a documented method and the paper’s global perspective. Its daily numbers were not part of the scoreboard we reproduced.' },
    { bestFor: 'Best district-by-district House analysis', kind: 'Probabilistic model and ratings', access: 'Published with The Argument',
      text: 'Split Ticket pairs a House model with close reading of individual districts and candidates. It is a good second opinion when one race matters more to you than the national total.' },
    { bestFor: 'Best expert race ratings', kind: 'Expert ratings (categories, not probabilities)', access: 'Free ratings; subscription for analysis',
      text: 'Cook rates each race from Solid to Toss-up based on reporting and interviews. Ratings are categories, so they cannot be scored like probabilities.' },
    { bestFor: 'Best academic race ratings', kind: 'Expert ratings', access: 'Free',
      text: 'Published by the University of Virginia Center for Politics, the Crystal Ball rates every House, Senate and governor race, with short written explanations.' },
  ],
  fr: [
    { bestFor: 'Meilleur bilan d’ensemble', kind: 'Modèle probabiliste', access: 'Infolettre payante (détail du modèle réservé aux abonnés)',
      text: 'Le modèle de Nate Silver a obtenu le meilleur score final de tous les modèles de prévision sur la Chambre et le Sénat réunis en 2026, et il est resté dans le peloton de tête depuis la fin septembre. Si vous ne suivez qu’un prévisionniste américain, l’expérience derrière celui-ci est difficile à égaler.' },
    { bestFor: 'Meilleure prévision gratuite, et meilleur modèle pour les postes de gouverneur', kind: 'Modèle probabiliste', access: 'Gratuit, sans compte',
      text: 'Vote-Scope publie gratuitement des prévisions probabilistes pour chaque course à la Chambre, au Sénat et aux postes de gouverneur, en français, en anglais et en espagnol, à côté de prévisions pour le Canada, le Québec, le Royaume-Uni, la France et l’Espagne. Son modèle principal, Harfang des neiges, a obtenu le meilleur score final de tous les modèles sur les 34 courses de gouverneur, et il a fini troisième des modèles sur la Chambre et le Sénat réunis.' },
    { bestFor: 'Plus proche rival sur le Congrès', kind: 'Modèle probabiliste', access: 'Site web ; données par clé d’API',
      text: 'FiftyPlusOne a fini deuxième des modèles sur la Chambre et le Sénat réunis. Son avance sur Vote-Scope, sur ces 428 courses, est assez faible pour se confondre avec le bruit statistique d’une seule élection.' },
    { bestFor: 'Meilleure prévision finale au Sénat', kind: 'Modèle probabiliste et moyenne des sondages', access: 'Gratuit',
      text: 'Sur les 33 courses sénatoriales, Race to the WH a obtenu le meilleur score final de toutes les sources notées, modèles et marchés confondus. Sa prévision pour la Chambre était moins précise.' },
    { bestFor: 'Cotes les plus précises la veille du vote', kind: 'Marchés de prédiction (des prix, pas des prévisions)', access: 'Consultation gratuite',
      text: 'La veille du scrutin, les prix des marchés ont battu tous les modèles sur la Chambre et le Sénat. Plus tôt dans la campagne, c’était différent : de la fin septembre au jour du vote, Silver Bulletin et FiftyPlusOne ont eu de meilleurs scores en moyenne. Un prix dit ce que croient les parieurs ; il n’explique pas pourquoi.' },
    { bestFor: 'Le meilleur pour les déclarations du soir d’élection', kind: 'Déclarations de vainqueurs et modèle probabiliste', access: 'Résultats gratuits ; données de prévision vendues aux médias',
      text: 'DDHQ est surtout connu pour déclarer les vainqueurs le soir de l’élection, et plusieurs médias reprennent ses déclarations. Son modèle préélectoral a été moins précis que ceux de tête en 2026.' },
    { bestFor: 'Le meilleur pour un lectorat international', kind: 'Modèle probabiliste', access: 'Abonnement',
      text: 'Le modèle de The Economist s’accompagne d’une méthode documentée et du regard mondial du magazine. Ses chiffres quotidiens ne faisaient pas partie du tableau de scores que nous avons reproduit.' },
    { bestFor: 'Meilleure analyse de la Chambre, district par district', kind: 'Modèle probabiliste et cotes', access: 'Publié avec The Argument',
      text: 'Split Ticket associe un modèle de la Chambre à une lecture attentive des districts et des candidats. C’est un bon deuxième avis quand une course compte plus pour vous que le total national.' },
    { bestFor: 'Meilleures cotes d’experts', kind: 'Cotes d’experts (des catégories, pas des probabilités)', access: 'Cotes gratuites ; analyses sur abonnement',
      text: 'Cook classe chaque course de « Solid » à « Toss-up » à partir de reportages et d’entrevues. Ce sont des catégories : elles ne se notent pas comme des probabilités.' },
    { bestFor: 'Meilleures cotes universitaires', kind: 'Cotes d’experts', access: 'Gratuit',
      text: 'Publié par le Center for Politics de l’Université de Virginie, le Crystal Ball cote chaque course à la Chambre, au Sénat et aux postes de gouverneur, avec de courtes explications.' },
  ],
  es: [
    { bestFor: 'Mejor historial en conjunto', kind: 'Modelo probabilístico', access: 'Boletín de pago (detalle del modelo para suscriptores)',
      text: 'El modelo de Nate Silver obtuvo la mejor puntuación final de todos los modelos de pronóstico en la Cámara y el Senado de 2026 en conjunto, y se mantuvo entre los primeros desde finales de septiembre. Si solo sigue a un pronosticador estadounidense, la experiencia detrás de este es difícil de igualar.' },
    { bestFor: 'Mejor pronóstico gratuito, y mejor modelo para las gobernaciones', kind: 'Modelo probabilístico', access: 'Gratis, sin cuenta',
      text: 'Vote-Scope publica gratis pronósticos probabilísticos para cada carrera a la Cámara, al Senado y a las gobernaciones, en español, inglés y francés, junto con pronósticos para Canadá, Quebec, el Reino Unido, Francia y España. Su modelo principal, Harfang des neiges, obtuvo la mejor puntuación final de todos los modelos en las 34 carreras a gobernador y quedó tercero entre los modelos en la Cámara y el Senado en conjunto.' },
    { bestFor: 'El rival más cercano en el Congreso', kind: 'Modelo probabilístico', access: 'Sitio web; datos con clave de API',
      text: 'FiftyPlusOne quedó segundo entre los modelos en la Cámara y el Senado en conjunto. Su ventaja sobre Vote-Scope en esas 428 carreras es tan pequeña que entra en el ruido estadístico de una sola elección.' },
    { bestFor: 'Mejor pronóstico final del Senado', kind: 'Modelo probabilístico y promedio de encuestas', access: 'Gratis',
      text: 'En las 33 carreras al Senado, Race to the WH obtuvo la mejor puntuación final de todas las fuentes evaluadas, modelos y mercados incluidos. Su pronóstico de la Cámara fue menos preciso.' },
    { bestFor: 'Las cuotas más precisas en la víspera', kind: 'Mercados de predicción (precios, no pronósticos)', access: 'Consulta gratuita',
      text: 'En la víspera de la votación, los precios de los mercados superaron a todos los modelos en la Cámara y el Senado. Antes en la campaña fue distinto: desde finales de septiembre hasta el día de la elección, Silver Bulletin y FiftyPlusOne tuvieron mejores puntuaciones en promedio. Un precio dice lo que creen los apostadores; no explica por qué.' },
    { bestFor: 'El mejor para declarar ganadores en la noche electoral', kind: 'Declaraciones de ganadores y modelo probabilístico', access: 'Resultados gratis; datos de pronóstico vendidos a medios',
      text: 'DDHQ es conocido sobre todo por declarar ganadores la noche de la elección, y varios medios usan sus declaraciones. Su modelo preelectoral fue menos preciso que los primeros en 2026.' },
    { bestFor: 'El mejor para lectores internacionales', kind: 'Modelo probabilístico', access: 'Suscripción',
      text: 'El modelo de The Economist viene con un método documentado y la perspectiva global de la revista. Sus cifras diarias no formaron parte de la tabla de puntuaciones que reprodujimos.' },
    { bestFor: 'Mejor análisis de la Cámara, distrito por distrito', kind: 'Modelo probabilístico y calificaciones', access: 'Publicado con The Argument',
      text: 'Split Ticket combina un modelo de la Cámara con una lectura atenta de cada distrito y sus candidatos. Es una buena segunda opinión cuando una carrera le importa más que el total nacional.' },
    { bestFor: 'Mejores calificaciones de expertos', kind: 'Calificaciones de expertos (categorías, no probabilidades)', access: 'Calificaciones gratis; análisis con suscripción',
      text: 'Cook califica cada carrera de «Solid» a «Toss-up» a partir de reportajes y entrevistas. Son categorías, así que no se pueden puntuar como probabilidades.' },
    { bestFor: 'Mejores calificaciones académicas', kind: 'Calificaciones de expertos', access: 'Gratis',
      text: 'Publicado por el Center for Politics de la Universidad de Virginia, el Crystal Ball califica cada carrera a la Cámara, al Senado y a las gobernaciones, con breves explicaciones.' },
  ],
};

export const SCORE_ROWS = [
  { name: 'Polymarket / Kalshi', hs: [0.0204], s: [0.0381, 0.04], g: [0.0261, 0.0287], market: true },
  { name: 'Silver Bulletin', hs: [0.0225], s: [0.0312], g: [0.0333] },
  { name: 'FiftyPlusOne', hs: [0.0265], s: [0.0361], g: [] as number[] },
  { name: 'Vote-Scope', hs: [0.0289], s: [0.0333], g: [0.0311], us: true },
  { name: 'Race to the WH', hs: [0.0304], s: [0.0297], g: [0.0437] },
  { name: 'Decision Desk HQ', hs: [0.0312], s: [0.0523], g: [0.0493] },
];

export const LINKS: Record<Locale, { house: string; senate: string; governor: string; track: string }> = {
  en: { house: '/en/us/house/compare-forecasts/', senate: '/en/us/senate/compare-forecasts/', governor: '/en/us/governors/compare-forecasts/', track: '/en/track-record/' },
  fr: { house: '/fr/us/chambre/comparer-les-previsions/', senate: '/fr/us/senat/comparer-les-previsions/', governor: '/fr/us/gouverneurs/comparer-les-previsions/', track: '/fr/track-record/' },
  es: { house: '/es/us/house/comparar-pronosticos/', senate: '/es/us/senate/comparar-pronosticos/', governor: '/es/us/gobernadores/comparar-pronosticos/', track: '/es/track-record/' },
};

export const COPY = {
  en: {
    title: 'The 10 Best U.S. Election Forecast Models (2026 Midterms Review) | Vote-Scope',
    description: 'The best U.S. election forecasters after the 2026 midterms, each for what it does best: Silver Bulletin, Vote-Scope, FiftyPlusOne, Race to the WH, Polymarket, Kalshi, DDHQ, The Economist, Split Ticket, Cook and Sabato — with final-forecast accuracy scores.',
    h1: 'The 10 best U.S. election forecast models',
    listName: 'Best U.S. election forecast models',
    crumb: 'Best election forecasts', crumbUs: 'U.S.',
    updated: 'Updated', updatedDate: 'November 30, 2026', provisional: 'Provisional results, pending certification',
    lede: 'No single forecaster is best at everything. After the 2026 midterms, here is what each of the ten we follow does best, with accuracy scores where they can be measured.',
    disclosureLabel: 'Disclosure:',
    disclosure: 'this list is published by Vote-Scope, which is one of the models on it. The scores below are measured the same way for every source, including ours.',
    glance: 'At a glance', thForecaster: 'Forecaster', thBest: 'Best for', thAccess: 'Access',
    type: 'Type', access: 'Access', finalScore: 'Final Brier score, House + Senate', notScored: 'Not scored',
    seeOurs: 'See the Vote-Scope forecast', visit: (n: string) => `Visit ${n}`,
    scoresH: 'How they scored on November 3, 2026',
    scoresP: 'Brier score of each source’s final forecast, on every race the Associated Press had called by November 5. Lower is better; 0 would be a perfect forecast. Results are provisional until every state certifies.',
    thSource: 'Source', thHS: 'House + Senate (428)', thS: 'Senate (33)', thG: 'Governors (34)',
    scoresNote: 'Markets are shown for reference: they publish prices, not forecasts. FiftyPlusOne did not forecast governor races.',
    methodH: 'How we built this list',
    method: [
      'The scores use the method The New York Times applied in its November 6 comparison of forecasters: the Brier score of each final forecast against AP race calls. We read the other sources’ values from that comparison and computed Vote-Scope’s ourselves with the same races and the same rule. The Times did not rank Vote-Scope; we placed ourselves on its scale.',
      'One election is a small sample. Every race shares the same national environment, so a forecaster that read the national mood well looks good everywhere at once. The gap between FiftyPlusOne and Vote-Scope on Congress is not statistically significant, and the top three models are close.',
      'We also hold ourselves to the full campaign, not just the final day. Until late September our House forecast was too confident in some districts: eighteen eventual winners were given less than a 1% chance at some point, and over the whole campaign it ranks last of the seven sources. From late September on, it ranks third among models.',
      'Where a source has no score, we placed it for what it does best: expert ratings, reporting or district analysis. That part is our judgment, and we say so.',
    ],
    trackPre: 'Our past calls are on our', trackLink: 'track record page',
    alsoH: 'Also worth knowing', alsoSep: ': ',
    also: [
      ['Inside Elections', 'https://insideelections.com/ratings', 'careful expert ratings, especially on competitive House seats.'],
      ['VoteHub', 'https://votehub.com/', 'polling averages and election-night data.'],
      ['270toWin', 'https://www.270towin.com/', 'interactive maps and a consensus of expert ratings.'],
      ['ElectIndex', 'https://electindex.com/forecasts/', 'an independent probabilistic model.'],
    ],
    comparePre: 'To see every forecaster’s current numbers side by side, use our comparison pages for the',
    house: 'House', senate: 'the Senate', governors: 'governors', and: 'and',
    faqH: 'Frequently asked questions',
    faq: [
      ['What is the most accurate U.S. election forecast?', 'On the 2026 midterms, Silver Bulletin had the lowest final score among forecasting models on the House and Senate, FiftyPlusOne was second and Vote-Scope third. The gaps between them are small. Vote-Scope had the best model score on governor races, and Race to the WH on the Senate.'],
      ['Is there a free alternative to Silver Bulletin?', 'Yes. Vote-Scope publishes its full forecast for free, race by race, with no account, in English, French and Spanish. Race to the WH is also free.'],
      ['What happened to FiveThirtyEight?', 'ABC News shut down FiveThirtyEight in March 2025. Its forecasts no longer exist. Several of the models on this list now fill that role.'],
      ['Are prediction markets better than forecast models?', 'On election eve in 2026, Polymarket and Kalshi had the best scores on Congress. Over the last five weeks of the campaign, the best models did better on average. Markets and models answer different questions: a price reflects what traders bet, a model shows its reasoning.'],
    ],
  },
  fr: {
    title: 'Les 10 meilleurs modèles de prévision électorale aux États-Unis (bilan 2026) | Vote-Scope',
    description: 'Les meilleurs prévisionnistes électoraux américains après les élections de mi-mandat de 2026, chacun pour ce qu’il fait de mieux : Silver Bulletin, Vote-Scope, FiftyPlusOne, Race to the WH, Polymarket, Kalshi, DDHQ, The Economist, Split Ticket, Cook et Sabato — avec leurs scores de précision.',
    h1: 'Les 10 meilleurs modèles de prévision électorale aux États-Unis',
    listName: 'Meilleurs modèles de prévision électorale aux États-Unis',
    crumb: 'Meilleurs modèles de prévision', crumbUs: 'États-Unis',
    updated: 'Mis à jour le', updatedDate: '30 novembre 2026', provisional: 'Résultats provisoires, en attente de certification',
    lede: 'Aucun prévisionniste n’est le meilleur en tout. Après les élections de mi-mandat de 2026, voici ce que chacun des dix que nous suivons fait de mieux, avec des scores de précision quand ils se mesurent.',
    disclosureLabel: 'Divulgation :',
    disclosure: 'cette liste est publiée par Vote-Scope, l’un des modèles qui y figurent. Les scores ci-dessous sont mesurés de la même façon pour toutes les sources, y compris la nôtre.',
    glance: 'En un coup d’œil', thForecaster: 'Prévisionniste', thBest: 'Le meilleur pour', thAccess: 'Accès',
    type: 'Type', access: 'Accès', finalScore: 'Score de Brier final, Chambre + Sénat', notScored: 'Non noté',
    seeOurs: 'Voir la prévision de Vote-Scope', visit: (n: string) => `Visiter ${n}`,
    scoresH: 'Leurs scores au 3 novembre 2026',
    scoresP: 'Score de Brier de la prévision finale de chaque source, sur toutes les courses déclarées par l’Associated Press au 5 novembre. Plus bas, c’est mieux ; 0 serait une prévision parfaite. Résultats provisoires jusqu’à la certification dans chaque État.',
    thSource: 'Source', thHS: 'Chambre + Sénat (428)', thS: 'Sénat (33)', thG: 'Gouverneurs (34)',
    scoresNote: 'Les marchés sont indiqués à titre de repère : ils publient des prix, pas des prévisions. FiftyPlusOne ne prévoyait pas les courses de gouverneur.',
    methodH: 'Comment nous avons établi cette liste',
    method: [
      'Les scores suivent la méthode appliquée par le New York Times dans sa comparaison des prévisionnistes du 6 novembre : le score de Brier de chaque prévision finale, comparé aux déclarations de l’AP. Nous avons lu les valeurs des autres sources dans cette comparaison et calculé celle de Vote-Scope nous-mêmes, sur les mêmes courses et avec la même règle. Le Times n’a pas classé Vote-Scope ; c’est nous qui nous sommes placés sur son échelle.',
      'Une élection, c’est un petit échantillon. Toutes les courses partagent le même climat national : un prévisionniste qui a bien lu l’humeur du pays paraît bon partout à la fois. L’écart entre FiftyPlusOne et Vote-Scope sur le Congrès n’est pas statistiquement significatif, et les trois premiers modèles sont proches.',
      'Nous nous jugeons aussi sur toute la campagne, pas seulement sur le dernier jour. Jusqu’à la fin septembre, notre prévision de la Chambre était trop sûre d’elle dans certains districts : dix-huit futurs vainqueurs ont reçu à un moment moins de 1 % de chances, et sur l’ensemble de la campagne elle se classe dernière des sept sources. À partir de la fin septembre, elle est troisième des modèles.',
      'Quand une source n’a pas de score, nous l’avons placée pour ce qu’elle fait de mieux : cotes d’experts, reportage ou analyse par district. Cette partie relève de notre jugement, et nous le disons.',
    ],
    trackPre: 'Nos appels passés sont sur notre', trackLink: 'page de bilan',
    alsoH: 'À connaître aussi', alsoSep: ' : ',
    also: [
      ['Inside Elections', 'https://insideelections.com/ratings', 'des cotes d’experts soignées, surtout sur les sièges disputés de la Chambre.'],
      ['VoteHub', 'https://votehub.com/', 'des moyennes de sondages et des données du soir d’élection.'],
      ['270toWin', 'https://www.270towin.com/', 'des cartes interactives et un consensus des cotes d’experts.'],
      ['ElectIndex', 'https://electindex.com/forecasts/', 'un modèle probabiliste indépendant.'],
    ],
    comparePre: 'Pour voir les chiffres actuels de chaque prévisionniste côte à côte, consultez nos pages de comparaison pour la',
    house: 'Chambre', senate: 'le Sénat', governors: 'les gouverneurs', and: 'et',
    faqH: 'Questions fréquentes',
    faq: [
      ['Quelle est la prévision électorale américaine la plus précise ?', 'Aux élections de mi-mandat de 2026, Silver Bulletin a obtenu le meilleur score final des modèles de prévision sur la Chambre et le Sénat, FiftyPlusOne est deuxième et Vote-Scope troisième. Les écarts entre eux sont faibles. Vote-Scope a le meilleur score des modèles pour les gouverneurs, et Race to the WH pour le Sénat.'],
      ['Existe-t-il une solution gratuite à Silver Bulletin ?', 'Oui. Vote-Scope publie gratuitement sa prévision complète, course par course, sans compte, en français, en anglais et en espagnol. Race to the WH est aussi gratuit.'],
      ['Qu’est-il arrivé à FiveThirtyEight ?', 'ABC News a fermé FiveThirtyEight en mars 2025. Ses prévisions n’existent plus. Plusieurs modèles de cette liste occupent maintenant ce rôle.'],
      ['Les marchés de prédiction sont-ils meilleurs que les modèles ?', 'La veille du vote en 2026, Polymarket et Kalshi ont eu les meilleurs scores sur le Congrès. Sur les cinq dernières semaines de la campagne, les meilleurs modèles ont fait mieux en moyenne. Marchés et modèles répondent à des questions différentes : un prix reflète ce que parient les gens, un modèle montre son raisonnement.'],
    ],
  },
  es: {
    title: 'Los 10 mejores modelos de pronóstico electoral de EE. UU. (balance 2026) | Vote-Scope',
    description: 'Los mejores pronosticadores electorales de Estados Unidos tras las elecciones de medio mandato de 2026, cada uno por lo que mejor hace: Silver Bulletin, Vote-Scope, FiftyPlusOne, Race to the WH, Polymarket, Kalshi, DDHQ, The Economist, Split Ticket, Cook y Sabato — con sus puntuaciones de precisión.',
    h1: 'Los 10 mejores modelos de pronóstico electoral de Estados Unidos',
    listName: 'Mejores modelos de pronóstico electoral de Estados Unidos',
    crumb: 'Mejores modelos de pronóstico', crumbUs: 'EE. UU.',
    updated: 'Actualizado el', updatedDate: '30 de noviembre de 2026', provisional: 'Resultados provisionales, pendientes de certificación',
    lede: 'Ningún pronosticador es el mejor en todo. Tras las elecciones de medio mandato de 2026, esto es lo que mejor hace cada uno de los diez que seguimos, con puntuaciones de precisión cuando se pueden medir.',
    disclosureLabel: 'Aviso:',
    disclosure: 'esta lista la publica Vote-Scope, que es uno de los modelos incluidos. Las puntuaciones se miden igual para todas las fuentes, incluida la nuestra.',
    glance: 'De un vistazo', thForecaster: 'Pronosticador', thBest: 'El mejor para', thAccess: 'Acceso',
    type: 'Tipo', access: 'Acceso', finalScore: 'Puntuación de Brier final, Cámara + Senado', notScored: 'Sin puntuación',
    seeOurs: 'Ver el pronóstico de Vote-Scope', visit: (n: string) => `Visitar ${n}`,
    scoresH: 'Sus puntuaciones al 3 de noviembre de 2026',
    scoresP: 'Puntuación de Brier del pronóstico final de cada fuente, en todas las carreras que Associated Press había declarado al 5 de noviembre. Cuanto más baja, mejor; 0 sería un pronóstico perfecto. Resultados provisionales hasta que cada estado certifique.',
    thSource: 'Fuente', thHS: 'Cámara + Senado (428)', thS: 'Senado (33)', thG: 'Gobernadores (34)',
    scoresNote: 'Los mercados se muestran como referencia: publican precios, no pronósticos. FiftyPlusOne no pronosticó las gobernaciones.',
    methodH: 'Cómo elaboramos esta lista',
    method: [
      'Las puntuaciones siguen el método que The New York Times aplicó en su comparación de pronosticadores del 6 de noviembre: la puntuación de Brier de cada pronóstico final frente a las declaraciones de AP. Tomamos los valores de las demás fuentes de esa comparación y calculamos el de Vote-Scope nosotros mismos, con las mismas carreras y la misma regla. El Times no clasificó a Vote-Scope; fuimos nosotros quienes nos situamos en su escala.',
      'Una elección es una muestra pequeña. Todas las carreras comparten el mismo clima nacional, así que un pronosticador que leyó bien el ánimo del país parece acertado en todas a la vez. La diferencia entre FiftyPlusOne y Vote-Scope en el Congreso no es estadísticamente significativa, y los tres primeros modelos están cerca.',
      'También nos medimos en toda la campaña, no solo el último día. Hasta finales de septiembre, nuestro pronóstico de la Cámara tenía demasiada confianza en algunos distritos: dieciocho futuros ganadores recibieron en algún momento menos de un 1 % de probabilidad, y en el conjunto de la campaña queda último de las siete fuentes. Desde finales de septiembre, es tercero entre los modelos.',
      'Cuando una fuente no tiene puntuación, la situamos por lo que mejor hace: calificaciones de expertos, reportajes o análisis por distrito. Esa parte es nuestro criterio, y lo decimos.',
    ],
    trackPre: 'Nuestros aciertos y fallos anteriores están en nuestra', trackLink: 'página de historial',
    alsoH: 'También vale la pena conocer', alsoSep: ': ',
    also: [
      ['Inside Elections', 'https://insideelections.com/ratings', 'calificaciones de expertos cuidadosas, sobre todo en los escaños disputados de la Cámara.'],
      ['VoteHub', 'https://votehub.com/', 'promedios de encuestas y datos de la noche electoral.'],
      ['270toWin', 'https://www.270towin.com/', 'mapas interactivos y un consenso de calificaciones de expertos.'],
      ['ElectIndex', 'https://electindex.com/forecasts/', 'un modelo probabilístico independiente.'],
    ],
    comparePre: 'Para ver las cifras actuales de cada pronosticador lado a lado, use nuestras páginas de comparación de la',
    house: 'Cámara', senate: 'el Senado', governors: 'las gobernaciones', and: 'y',
    faqH: 'Preguntas frecuentes',
    faq: [
      ['¿Cuál es el pronóstico electoral de Estados Unidos más preciso?', 'En las elecciones de medio mandato de 2026, Silver Bulletin obtuvo la mejor puntuación final entre los modelos de pronóstico en la Cámara y el Senado, FiftyPlusOne fue segundo y Vote-Scope tercero. Las diferencias entre ellos son pequeñas. Vote-Scope tuvo la mejor puntuación entre los modelos en las gobernaciones, y Race to the WH en el Senado.'],
      ['¿Hay una alternativa gratuita a Silver Bulletin?', 'Sí. Vote-Scope publica gratis su pronóstico completo, carrera por carrera, sin cuenta, en español, inglés y francés. Race to the WH también es gratuito.'],
      ['¿Qué pasó con FiveThirtyEight?', 'ABC News cerró FiveThirtyEight en marzo de 2025. Sus pronósticos ya no existen. Varios modelos de esta lista ocupan ahora ese lugar.'],
      ['¿Son mejores los mercados de predicción que los modelos?', 'En la víspera de la elección de 2026, Polymarket y Kalshi tuvieron las mejores puntuaciones en el Congreso. En las últimas cinco semanas de campaña, los mejores modelos lo hicieron mejor en promedio. Mercados y modelos responden a preguntas distintas: un precio refleja lo que se apuesta, un modelo muestra su razonamiento.'],
    ],
  },
} as const;

export const urlFor = (b: Base, locale: Locale) => (typeof b.url === 'string' ? b.url : b.url[locale]);

export function bestUsForecastsMeta(locale: Locale) {
  const C = COPY[locale];
  const canonical = PATHS[locale];
  const jsonLd = [
    {
      '@context': 'https://schema.org', '@type': 'Article', headline: C.h1, description: C.description,
      url: canonical, inLanguage: locale, dateModified: UPDATED,
      publisher: { '@type': 'Organization', name: 'Vote-Scope', url: 'https://vote-scope.com/' },
    },
    {
      '@context': 'https://schema.org', '@type': 'ItemList', name: C.listName,
      itemListOrder: 'https://schema.org/ItemListOrderAscending', numberOfItems: BASE.length,
      itemListElement: BASE.map((b, i) => ({ '@type': 'ListItem', position: i + 1, name: `${b.name} — ${ENTRIES[locale][i].bestFor}`, url: urlFor(b, locale) })),
    },
    {
      '@context': 'https://schema.org', '@type': 'FAQPage',
      mainEntity: C.faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
    },
    {
      '@context': 'https://schema.org', '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Vote-Scope', item: `https://vote-scope.com/${locale}/` },
        { '@type': 'ListItem', position: 2, name: C.crumbUs, item: `https://vote-scope.com/${locale}/us/` },
        { '@type': 'ListItem', position: 3, name: C.crumb, item: canonical },
      ],
    },
  ];
  return { title: C.title, description: C.description, canonical, alternates: PATHS, jsonLd };
}

