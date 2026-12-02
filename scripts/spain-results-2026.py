"""Normalise les résultats provisionnels officiels du 29N (Intérieur, 99,99 %)
vers les clés de parti du modèle (web_data/spain/latest.json).

Entrée : web_data/spain/results_2026_raw.json (relevé du flux national de
resultados.29neleccionesgenerales.es, 30/11/2026, partis ≥ 1 % ou élus par
province). Sortie : web_data/spain/results_2026.json.

Regroupements : UPN-PP compté avec le PP (comme le modèle), fédérations du PSOE
avec le PSOE, l'espace de Sumar = Frente Amplio et ses listes régionales +
Compromís (comme en 2023)."""
import json, collections, pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1] / 'web_data' / 'spain'
raw = json.loads((ROOT / 'results_2026_raw.json').read_text())

FAMILY = {
    'pp': ['7', '46', '67'],
    'psoe': ['1', '16', '24', '41', '54', '64', '68'],
    'vox': ['6'],
    'sumar': ['13', '14', '23', '25', '30', '45', '57', '72', '77', '130', '154'],
    'podemos': ['12'], 'salf': ['3'], 'erc': ['43'], 'junts': ['42'],
    'bildu': ['69', '133'], 'pnv': ['70'], 'bng': ['56', '109'], 'cc': ['28', '137'],
    'adelante_andalucia': ['4'],
}
CODE2KEY = {c: k for k, cs in FAMILY.items() for c in cs}

def fold(rows, validos):
    out = collections.defaultdict(lambda: {'votes': 0, 'seats': 0})
    for code, votes, _pct, seats in rows:
        k = CODE2KEY.get(code)
        if k is None:
            continue
        out[k]['votes'] += votes
        out[k]['seats'] += seats
    return {k: {**v, 'pct': round(v['votes'] / validos * 100, 2)} for k, v in out.items()}

provinces = {}
for p in raw['provinces']:
    parties = fold(p['p'], p['validos'])
    provinces[p['code']] = {
        'turnout': p['turnout'], 'valid_votes': p['validos'],
        'seats': {k: v['seats'] for k, v in parties.items() if v['seats'] > 0},
        'parties': parties,
    }

# National : voix du flux national de l'Intérieur (il agrège déjà les listes
# régionales sous 1 %, absentes du relevé par province), sièges des provinces.
validos = raw['national']['validos']
national = fold(raw['national']['p'], validos)
for k in national:
    national[k]['seats'] = sum(pr['parties'].get(k, {}).get('seats', 0) for pr in provinces.values())
assert sum(v['seats'] for v in national.values()) == 350
out = {
    'source': {
        'name': 'Ministerio del Interior, resultados provisionales',
        'url': 'https://resultados.29neleccionesgenerales.es/',
        'counted_pct': raw['national']['mesas_pct'],
        'as_of': raw['national']['fecha'],
        'status': 'provisional',
    },
    'election_day': '2026-11-29',
    'turnout': raw['national']['turnout'],
    'valid_votes': validos,
    'national': dict(sorted(national.items(), key=lambda kv: (-kv[1]['seats'], -kv[1]['votes']))),
    'blocs': {
        'pp_vox': national['pp']['seats'] + national['vox']['seats'],
        'investiture_2023': sum(national.get(k, {}).get('seats', 0) for k in ['psoe', 'sumar', 'erc', 'junts', 'bildu', 'pnv', 'bng', 'cc']),
    },
    'provinces': provinces,
}
(ROOT / 'results_2026.json').write_text(json.dumps(out, ensure_ascii=False, indent=1) + '\n')
print({k: (v['seats'], v['pct']) for k, v in out['national'].items()}, out['blocs'])
