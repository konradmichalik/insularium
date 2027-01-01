/* ---------- Sonderregel der laufenden Insel: Etappen der Reise und die Insel des Tages spielen in fester Jahreszeit oder bei Nacht und bevorzugen eine Landschaft ---------- */
const DAILY_SKIES = ['spring', 'summer', 'autumn', 'winter', 'night', null];
const DAILY_MORE = ['wald', 'feld', 'wasser', 'wiese', 'dorf', 'berg', null, null];
const MORE_NAMES = {
  wald: 'mehr Wald',
  feld: 'mehr Felder',
  wasser: 'mehr Wasser',
  wiese: 'mehr Wiesen',
  dorf: 'mehr Dörfer',
  berg: 'mehr Berge'
};
const dailyRules = new Map();
// Die Regel des Tages folgt allein aus dem Datum, damit sie für alle gleich ist
function dailyRule(day) {
  if (dailyRules.has(day)) return dailyRules.get(day);
  const h = Math.imul(day ^ 0x5bd1e995, 2654435761) >>> 0,
    sky = DAILY_SKIES[h % DAILY_SKIES.length],
    more = DAILY_MORE[(h >>> 8) % DAILY_MORE.length],
    S = sky && sky !== 'night' ? SEASONS.find(x => x.key === sky) : null,
    parts = [sky === 'night' ? 'Nacht' : S ? `${S.name}: ${S.note}` : '', more ? MORE_NAMES[more] : ''].filter(Boolean),
    rule = {
      season: S ? sky : null,
      night: sky === 'night',
      more,
      short:
        [sky === 'night' ? '☾ Nacht' : S ? `${S.glyph} ${S.name}` : '', more ? MORE_NAMES[more] : ''].filter(Boolean).join(' · ') ||
        'ohne Sonderregel',
      label: parts.join(' · ') || 'ohne Sonderregel'
    };
  dailyRules.set(day, rule);
  return rule;
}
const todayNumber = () => parseInt(today().replace(/-/g, ''), 10);
/* Inselregel der freien Insel: eine je Partie, damit sich die Inseln unterschiedlich spielen. Entweder mögen sich zwei Landschaften,
   die sonst nichts voneinander haben (pair: gilt, egal welche von beiden gelegt wird), oder die Gebiete zählen am Ende anders (twice).
   Es gibt sie, sobald Gebiete bekannt sind, also nach der Waldinsel der Reise. */
const ISLE_RULES = [
  { key: 'hafen', pair: ['dorf', 'wasser'], pts: 10 },
  { key: 'alm', pair: ['wiese', 'berg'], pts: 15 },
  { key: 'graben', pair: ['feld', 'wasser'], pts: 10 },
  { key: 'waldrand', pair: ['wald', 'wiese'], pts: 10 },
  { key: 'bergwald', pair: ['berg', 'wald'], pts: 10 },
  { key: 'waldsee', pair: ['wasser', 'wald'], pts: 10 },
  { key: 'klein', text: 'Gebiete bis 5 Kacheln zählen doppelt', twice: n => n <= 5 },
  { key: 'weit', text: 'Gebiete ab 10 Kacheln zählen doppelt', twice: n => n >= 10 }
];
for (const R of ISLE_RULES) if (R.pair) R.text = `${TYPES[R.pair[0]].name} neben ${TYPES[R.pair[1]].name}: +${R.pts}`;
const isleRuleOf = base => ISLE_RULES[(Math.imul(base ^ 0x2545f491, 2654435761) >>> 9) % ISLE_RULES.length];
const isleRule = () => (mode === 'free' && !demo && !tutGame && campDone('wald', 2) ? isleRuleOf(runBase) : null);
// was die Inselregel einer Kachel an einem Platz bringt
function ruleGain(q, r, type) {
  const R = isleRule();
  if (!R || !R.pair || !R.pair.includes(type)) return 0;
  const other = R.pair[R.pair[0] === type ? 1 : 0];
  return R.pts * neighbours(q, r).filter(n => n.type === other).length;
}
const campRules = new Map();
function gameRule() {
  if (mode === 'camp' && camp) {
    const id = camp.type + camp.i;
    let rule = campRules.get(id);
    if (!rule) {
      const st = STAGES[camp.type][camp.i];
      rule = { season: st.season || null, night: !!st.night, more: camp.type };
      campRules.set(id, rule); // die Bildschleife fragt in jedem Bild
    }
    return rule;
  }
  return mode === 'daily' ? dailyRule(runBase) : null;
}
