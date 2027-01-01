/* ---------- Punkte eines Zuges ---------- */
// eine Etappe der Reise spielt ganz in einer Jahreszeit
function gain(q, r, type) {
  let g = baseGain(q, r, type) + ruleGain(q, r, type);
  const S = seasonAt(placed);
  if (S) {
    if (type === S.type) g *= 2;
    if (S.key === 'winter' && type !== 'wasser') g += 5 * neighbours(q, r).filter(n => n.type === 'wasser').length;
  }
  return g;
}
function baseGain(q, r, type) {
  const ns = neighbours(q, r),
    cnt = k => ns.filter(n => n.type === k).length;
  if (type === 'wueste') return Math.max(0, 10 * (cnt('wasser') + cnt('dorf')) + 5 * cnt('wueste') - 5 * (cnt('wald') + cnt('feld')));
  if (type === 'fluss') return 10 * (cnt('fluss') + cnt('wasser')) + 5 * cnt('feld'); // ein Fluss sucht Anschluss und bewässert Felder
  if (type === 'feld') return Math.max(0, 10 * cnt('feld') + 5 * cnt('dorf') - 5 * cnt('wueste')); // neben der Wüste verdorrt es
  if (type === 'dorf') return 5 * new Set(ns.map(n => n.type)).size;
  if (type === 'berg') return 15 * cnt('berg');
  if (type === 'wiese') return 5 * ns.length;
  return Math.max(0, 10 * cnt(type) - (type === 'wald' ? 5 * cnt('wueste') : 0));
}
function groupSize(q, r, seenAll) {
  const start = map.get(key(q, r));
  if (!start) return 0;
  const seen = new Set([key(q, r)]),
    stack = [start];
  while (stack.length) {
    const c = stack.pop();
    for (const n of neighbours(c.q, c.r))
      if (n.type === start.type && !seen.has(key(n.q, n.r))) {
        seen.add(key(n.q, n.r));
        stack.push(n);
      }
  }
  if (seenAll) for (const k of seen) seenAll.add(k);
  return seen.size;
}
/* ---------- Gebiete: am Ende der Insel bringt jede Kachel eines Gebiets Punkte für jede Verwandlungsart, die darin vorkommt ----------
   Große Gebiete allein zählen also nichts, und ebenso wenig eine bunte Streuung: lohnend ist, was beides verbindet. */
const AREA_MIN = 3,
  AREA_PTS = 10;
function areas() {
  const seen = new Set(),
    out = [],
    R = isleRule();
  for (const [k, t] of map) {
    if (seen.has(k)) continue;
    const own = new Set();
    groupSize(t.q, t.r, own);
    const list = [...own].map(id => map.get(id)),
      kinds = new Set();
    for (const id of own) seen.add(id);
    for (const m of list) if (!m.opt && RBY[m.type + m.v]) kinds.add(m.type + m.v);
    if (list.length < AREA_MIN || !kinds.size) continue;
    const times = R && R.twice && R.twice(list.length) ? 2 : 1; // die Inselregel kann Gebiete doppelt zählen lassen
    out.push({ type: t.type, list, n: list.length, kinds: [...kinds], times, value: list.length * kinds.size * AREA_PTS * times });
  }
  return out.sort((a, b) => a.value - b.value);
}
const areaSum = () => areas().reduce((n, a) => n + a.value, 0);
